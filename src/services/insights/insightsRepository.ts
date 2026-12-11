import type { SupabaseClient } from '@supabase/supabase-js';

import {
  buildDashboardAndInsightsSnapshot,
  buildInsightsDateRange,
  buildPreviousComparisonRange,
  deduplicateSessionsAndEntries,
  DEFAULT_INSIGHTS_TIMEZONE,
  type RawConsumableRecordSet,
} from '@/domain/insights';
import type { ConsumptionEntry, ConsumptionSession } from '@/domain/models/consumption';
import type {
  DashboardAndInsightsSnapshot,
  InsightsPeriodPreset,
  InsightsSyncSummary,
} from '@/domain/models/insights';
import { getSupabaseClient } from '@/services/supabase';
import { consumptionStorage, type ConsumptionStorage } from '@/storage/consumptionStorage';
import { getLastSyncTimestamp } from '@/storage/sync/syncMetadata';

export interface InsightsQueryOptions {
  userId: string;
  preset: InsightsPeriodPreset;
  customStartDate?: string;
  customEndDate?: string;
  timeZone?: string;
  now?: Date;
}

export interface InsightsRepositoryDependencies {
  storage?: ConsumptionStorage;
  supabaseClient?: SupabaseClient | null;
  getLastSyncAt?: (userId: string) => Promise<string | null>;
}

interface RemoteSessionRow {
  id: string;
  user_id: string;
  title: string | null;
  started_at: string;
  ended_at: string | null;
  status: ConsumptionSession['status'];
  client_revision: number;
  created_at: string;
  updated_at: string;
}

interface RemoteEntryRow {
  id: string;
  session_id: string;
  user_id: string;
  beverage_id: string | null;
  beverage_name_snapshot: string;
  brand_name_snapshot: string | null;
  category_name_snapshot: string | null;
  abv_percentage_snapshot: number | string;
  source_name_snapshot: string | null;
  verification_status_snapshot: ConsumptionEntry['verificationStatusSnapshot'];
  volume_ml: number | string;
  ethanol_grams: number | string;
  alcohol_calories: number | string;
  calculation_version: string;
  consumed_at: string;
  notes: string | null;
  client_idempotency_key: string;
  client_revision: number;
  created_at: string;
  updated_at: string;
}

function mapRemoteSession(row: RemoteSessionRow): ConsumptionSession {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    status: row.status,
    clientRevision: row.client_revision,
    syncStatus: 'synced',
    lastSyncError: null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRemoteEntry(row: RemoteEntryRow): ConsumptionEntry {
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    beverageId: row.beverage_id,
    beverageNameSnapshot: row.beverage_name_snapshot,
    brandNameSnapshot: row.brand_name_snapshot,
    categoryNameSnapshot: row.category_name_snapshot,
    abvPercentageSnapshot: Number(row.abv_percentage_snapshot),
    sourceNameSnapshot: row.source_name_snapshot,
    verificationStatusSnapshot: row.verification_status_snapshot,
    volumeMl: Number(row.volume_ml),
    ethanolGrams: Number(row.ethanol_grams),
    ethanolGramsExact: String(row.ethanol_grams),
    alcoholCalories: Number(row.alcohol_calories),
    alcoholCaloriesExact: String(row.alcohol_calories),
    calculationVersion: row.calculation_version,
    consumedAt: row.consumed_at,
    notes: row.notes,
    clientIdempotencyKey: row.client_idempotency_key,
    clientRevision: row.client_revision,
    syncStatus: 'synced',
    lastSyncError: null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function fetchBoundedRemoteRecords(
  client: SupabaseClient,
  startInstantIso: string,
  endInstantIso: string,
): Promise<{ records: RawConsumableRecordSet; reachable: boolean }> {
  try {
    const [{ data: sessionsData, error: sessionsErr }, { data: entriesData, error: entriesErr }] =
      await Promise.all([
        client.rpc('get_bounded_consumption_sessions', {
          p_start_at: startInstantIso,
          p_end_at: endInstantIso,
        }),
        client.rpc('get_bounded_consumption_entries', {
          p_start_at: startInstantIso,
          p_end_at: endInstantIso,
        }),
      ]);

    if (sessionsErr || entriesErr) {
      return { records: { sessions: [], entries: [] }, reachable: false };
    }

    return {
      records: {
        sessions: ((sessionsData ?? []) as RemoteSessionRow[]).map(mapRemoteSession),
        entries: ((entriesData ?? []) as RemoteEntryRow[]).map(mapRemoteEntry),
      },
      reachable: true,
    };
  } catch {
    return { records: { sessions: [], entries: [] }, reachable: false };
  }
}

/**
 * Bounded, offline-capable insights service combining scoped local SQLite records
 * with bounded remote Supabase RPC snapshots without double-counting.
 */
export function createInsightsRepository(deps: InsightsRepositoryDependencies = {}) {
  const storage = deps.storage ?? consumptionStorage;
  const readLastSync = deps.getLastSyncAt ?? getLastSyncTimestamp;

  return {
    async loadDashboardAndInsights(
      options: InsightsQueryOptions,
    ): Promise<DashboardAndInsightsSnapshot> {
      const dateRange = buildInsightsDateRange({
        preset: options.preset,
        customStartDate: options.customStartDate,
        customEndDate: options.customEndDate,
        timeZone: options.timeZone ?? DEFAULT_INSIGHTS_TIMEZONE,
        now: options.now,
      });
      const previousRange = buildPreviousComparisonRange(dateRange);

      const localWithTotals = await storage.listSessionsWithTotals(options.userId);
      const localSessions = localWithTotals.map((s) => s.session);
      const localEntries: ConsumptionEntry[] = [];
      for (const s of localWithTotals) {
        const sessionEntries = await storage.listEntriesForSession(options.userId, s.session.id);
        localEntries.push(...sessionEntries);
      }
      const queue = await storage.listQueue(options.userId);

      const client = deps.supabaseClient !== undefined ? deps.supabaseClient : getSupabaseClient();

      let remoteRecords: RawConsumableRecordSet = { sessions: [], entries: [] };
      let remoteReachable = false;

      if (client) {
        const remoteFetch = await fetchBoundedRemoteRecords(
          client,
          previousRange.startInstantIso,
          dateRange.endInstantIso,
        );
        remoteRecords = remoteFetch.records;
        remoteReachable = remoteFetch.reachable;
      }

      const merged = deduplicateSessionsAndEntries(
        { sessions: localSessions, entries: localEntries },
        remoteRecords,
        options.userId,
      );

      const pendingSessionCount = queue.filter((q) => q.entityType === 'session').length;
      const pendingEntryCount = queue.filter((q) => q.entityType === 'entry').length;
      const totalPendingCount = queue.length;
      const lastSyncedAt = await readLastSync(options.userId);

      const dataSourceLabel = !client
        ? 'Local records only (Supabase not configured)'
        : !remoteReachable
          ? 'Offline mode — showing local records'
          : totalPendingCount > 0
            ? 'Unsynced local drafts + cloud records'
            : 'Synced with cloud';

      const syncSummary: InsightsSyncSummary = {
        lastSyncedAt,
        pendingSessionCount,
        pendingEntryCount,
        totalPendingCount,
        hasLocalUnsyncedRecords: totalPendingCount > 0,
        remoteConfigured: Boolean(client),
        dataSourceLabel,
      };

      return buildDashboardAndInsightsSnapshot({
        sessions: merged.sessions,
        entries: merged.entries,
        dateRange,
        syncSummary,
        now: options.now,
      });
    },
  };
}

export const insightsRepository = createInsightsRepository();
