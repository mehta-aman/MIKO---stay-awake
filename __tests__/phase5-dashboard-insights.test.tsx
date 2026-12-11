import fs from 'node:fs';
import path from 'node:path';

import type { SupabaseClient } from '@supabase/supabase-js';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeDashboardScreen from '../app/(protected)/home';
import PersonalInsightsScreen from '../app/(protected)/insights';
import {
  buildDashboardAndInsightsSnapshot,
  buildInsightsDateRange,
  deduplicateSessionsAndEntries,
  formatDateKeyInTimeZone,
} from '@/domain/insights';
import type { ConsumptionEntry, ConsumptionSession } from '@/domain/models/consumption';
import { createDefaultOnboardingProgress } from '@/domain/models/onboarding';
import { createInsightsRepository } from '@/services/insights/insightsRepository';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import {
  createConsumptionStorage,
  type ConsumptionStoreDriver,
  type SyncQueueRow,
} from '@/storage/consumptionStorage';
import { MikoThemeProvider, type ThemeMode } from '@/theme';

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: jest.fn(),
  }),
}));

const TEST_INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const createdClients: QueryClient[] = [];

function TestWrapper({
  children,
  themeMode = 'light',
}: {
  children: ReactNode;
  themeMode?: ThemeMode;
}) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  createdClients.push(client);
  return (
    <SafeAreaProvider initialMetrics={TEST_INITIAL_METRICS}>
      <QueryClientProvider client={client}>
        <MikoThemeProvider initialMode={themeMode}>{children}</MikoThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function makeSession(overrides: Partial<ConsumptionSession> = {}): ConsumptionSession {
  return {
    id: 'sess-1',
    userId: 'user-1',
    title: 'Evening',
    startedAt: '2026-12-11T12:00:00Z',
    endedAt: null,
    status: 'active',
    clientRevision: 1,
    syncStatus: 'synced',
    lastSyncError: null,
    createdAt: '2026-12-11T12:00:00Z',
    updatedAt: '2026-12-11T12:00:00Z',
    ...overrides,
  };
}

function makeEntry(overrides: Partial<ConsumptionEntry> = {}): ConsumptionEntry {
  return {
    id: 'entry-1',
    sessionId: 'sess-1',
    userId: 'user-1',
    beverageId: 'bev-1',
    beverageNameSnapshot: 'Crisp Lager',
    brandNameSnapshot: 'Sample Brewery',
    categoryNameSnapshot: 'Beer',
    abvPercentageSnapshot: 5,
    sourceNameSnapshot: 'Verified Label',
    verificationStatusSnapshot: 'verified',
    volumeMl: 330,
    ethanolGrams: 13.0185,
    ethanolGramsExact: '13.0185',
    alcoholCalories: 91.1295,
    alcoholCaloriesExact: '91.1295',
    calculationVersion: '1.0.0',
    consumedAt: '2026-12-11T12:00:00Z',
    notes: null,
    clientIdempotencyKey: 'idem-1',
    clientRevision: 1,
    syncStatus: 'synced',
    lastSyncError: null,
    createdAt: '2026-12-11T12:00:00Z',
    updatedAt: '2026-12-11T12:00:00Z',
    ...overrides,
  };
}

describe('Phase 5 Personal Dashboard & Insights', () => {
  afterEach(() => {
    while (createdClients.length > 0) {
      createdClients.pop()?.clear();
    }
  });

  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
  });

  describe('SQL Migration Security Inspection', () => {
    it('defines SECURITY INVOKER bounded insights RPCs preserving RLS', () => {
      const sql = fs.readFileSync(
        path.resolve(__dirname, '../supabase/migrations/202612110006_dashboard_insights_rpc.sql'),
        'utf8',
      );
      expect(sql).toContain('get_bounded_consumption_sessions');
      expect(sql).toContain('get_bounded_consumption_entries');
      expect(sql).toContain('get_period_consumption_summary');
      expect(sql).toContain('SECURITY INVOKER');
      expect(sql).toContain('public.is_eligible_authenticated_user()');
    });
  });

  describe('Date Ranges & Timezone Boundaries', () => {
    it('computes 7d, 30d, 90d, and custom ranges and handles IST vs UTC day boundaries', () => {
      const now = new Date('2026-12-11T10:00:00Z'); // 15:30 IST on Dec 11
      const range7d = buildInsightsDateRange({ preset: '7d', timeZone: 'Asia/Kolkata', now });
      expect(range7d.startDate).toBe('2026-12-05');
      expect(range7d.endDate).toBe('2026-12-11');
      expect(range7d.totalDays).toBe(7);
      expect(range7d.isIncompleteCurrentPeriod).toBe(true);

      const range30d = buildInsightsDateRange({ preset: '30d', timeZone: 'Asia/Kolkata', now });
      expect(range30d.totalDays).toBe(30);

      const range90d = buildInsightsDateRange({ preset: '90d', timeZone: 'Asia/Kolkata', now });
      expect(range90d.totalDays).toBe(90);

      const custom = buildInsightsDateRange({
        preset: 'custom',
        customStartDate: '2026-11-01',
        customEndDate: '2026-11-10',
        timeZone: 'Asia/Kolkata',
        now,
      });
      expect(custom.totalDays).toBe(10);
      expect(custom.isIncompleteCurrentPeriod).toBe(false);

      expect(() =>
        buildInsightsDateRange({
          preset: 'custom',
          customStartDate: '2026-12-10',
          customEndDate: '2026-12-01',
        }),
      ).toThrow(/Start date cannot be after end date/i);

      // 2026-12-10T19:00:00Z is 2026-12-11 00:30 in Asia/Kolkata (+05:30), but 2026-12-10 in UTC
      expect(formatDateKeyInTimeZone('2026-12-10T19:00:00Z', 'Asia/Kolkata')).toBe('2026-12-11');
      expect(formatDateKeyInTimeZone('2026-12-10T19:00:00Z', 'UTC')).toBe('2026-12-10');
    });
  });

  describe('Aggregation, Missing ABV, Zero Baselines & Deduplication', () => {
    it('aggregates exact ethanol/calories, excludes missing/invalid ABV, and rejects invalid entries', () => {
      const now = new Date('2026-12-11T12:00:00Z');
      const range = buildInsightsDateRange({ preset: '7d', timeZone: 'Asia/Kolkata', now });

      const sessions = [
        makeSession({ id: 's1', startedAt: '2026-12-11T10:00:00Z' }),
        makeSession({ id: 's2', startedAt: '2026-12-09T10:00:00Z' }),
      ];

      const entries = [
        makeEntry({
          id: 'e1',
          sessionId: 's1',
          volumeMl: 330,
          abvPercentageSnapshot: 5,
          consumedAt: '2026-12-11T10:00:00Z',
          categoryNameSnapshot: 'Beer',
          brandNameSnapshot: 'Brand A',
        }),
        makeEntry({
          id: 'e2',
          sessionId: 's2',
          beverageNameSnapshot: 'Red Wine',
          categoryNameSnapshot: 'Wine',
          brandNameSnapshot: 'Brand B',
          volumeMl: 150,
          abvPercentageSnapshot: 13.5,
          consumedAt: '2026-12-09T10:00:00Z',
        }),
        // Missing/invalid ABV must NOT be treated as 0; must be excluded from ethanol & disclosed
        makeEntry({
          id: 'e-missing-abv',
          sessionId: 's2',
          beverageNameSnapshot: 'Unknown Punch',
          categoryNameSnapshot: 'Other',
          volumeMl: 200,
          abvPercentageSnapshot: null as unknown as number,
          consumedAt: '2026-12-09T10:15:00Z',
        }),
        // Invalid volume / timestamp rejected cleanly
        makeEntry({
          id: 'e-invalid',
          sessionId: 's2',
          volumeMl: -50,
          abvPercentageSnapshot: 5,
          consumedAt: '2026-12-09T10:20:00Z',
        }),
      ];

      const snapshot = buildDashboardAndInsightsSnapshot({
        sessions,
        entries,
        dateRange: range,
        syncSummary: {
          lastSyncedAt: null,
          pendingSessionCount: 0,
          pendingEntryCount: 0,
          totalPendingCount: 0,
          hasLocalUnsyncedRecords: false,
          remoteConfigured: false,
          dataSourceLabel: 'Local records only',
        },
        now,
      });

      expect(snapshot.overview.totalSessions).toBe(2);
      // e1 (330) + e2 (150) + e-missing-abv (200) = 680 ml; e-invalid (-50) excluded
      expect(snapshot.overview.totalVolumeMl).toBe(680);
      // Ethanol: 13.0185 + 15.97725 = 28.99575 g
      expect(snapshot.overview.totalEthanolGramsExact).toBe('28.99575');
      expect(snapshot.overview.totalAlcoholCaloriesExact).toBe('202.97025');
      expect(snapshot.overview.excludedMissingAbv.excludedCount).toBe(1);
      expect(snapshot.overview.excludedMissingAbv.excludedVolumeMl).toBe(200);
      expect(snapshot.overview.excludedMissingAbv.explanation).toContain('excluded from ethanol');

      // Zero baseline comparison handled safely (no Infinity or NaN)
      expect(snapshot.comparison.ethanolGrams.baselineStatus).toBe('zero_baseline');
      expect(snapshot.comparison.ethanolGrams.percentageDelta).toBeNull();

      // Category distribution & disclaimer
      expect(snapshot.preferences.categoryDistribution.length).toBeGreaterThanOrEqual(2);
      expect(snapshot.preferences.disclaimer).toContain('recorded entries only');

      // Weekly grouping for 30d
      const range30 = buildInsightsDateRange({ preset: '30d', timeZone: 'Asia/Kolkata', now });
      const snap30 = buildDashboardAndInsightsSnapshot({
        sessions,
        entries,
        dateRange: range30,
        syncSummary: snapshot.syncSummary,
        now,
      });
      expect(snap30.timeSeries.length).toBeGreaterThanOrEqual(4);
      expect(snap30.timeSeries[snap30.timeSeries.length - 1]?.isIncomplete).toBe(true);
    });

    it('computes percentage deltas accurately when prior period has non-zero baseline', () => {
      const now = new Date('2026-12-11T12:00:00Z');
      const range = buildInsightsDateRange({ preset: '7d', timeZone: 'UTC', now });

      const sessions = [
        makeSession({ id: 'curr-s', startedAt: '2026-12-10T12:00:00Z' }),
        makeSession({ id: 'prev-s', startedAt: '2026-12-03T12:00:00Z' }),
      ];
      const entries = [
        makeEntry({
          id: 'curr-e',
          sessionId: 'curr-s',
          volumeMl: 300,
          abvPercentageSnapshot: 5,
          consumedAt: '2026-12-10T12:00:00Z',
        }),
        makeEntry({
          id: 'prev-e',
          sessionId: 'prev-s',
          volumeMl: 400,
          abvPercentageSnapshot: 5,
          consumedAt: '2026-12-03T12:00:00Z',
        }),
      ];

      const snap = buildDashboardAndInsightsSnapshot({
        sessions,
        entries,
        dateRange: range,
        syncSummary: {
          lastSyncedAt: null,
          pendingSessionCount: 0,
          pendingEntryCount: 0,
          totalPendingCount: 0,
          hasLocalUnsyncedRecords: false,
          remoteConfigured: false,
          dataSourceLabel: 'Local',
        },
        now,
      });

      expect(snap.comparison.volumeMl.baselineStatus).toBe('comparable');
      expect(snap.comparison.volumeMl.absoluteDelta).toBe(-100);
      expect(snap.comparison.volumeMl.percentageDelta).toBe(-25);
    });

    it('deduplicates overlapping local and cloud records and isolates users', () => {
      const localSess = makeSession({ id: 's1', userId: 'u1', syncStatus: 'synced' });
      const cloudSess = makeSession({ id: 's1', userId: 'u1', syncStatus: 'synced' });
      const otherUserSess = makeSession({ id: 's-other', userId: 'u2' });

      const localEntry = makeEntry({
        id: 'e1',
        userId: 'u1',
        clientIdempotencyKey: 'key-1',
        volumeMl: 500,
        clientRevision: 2,
        syncStatus: 'pending_update',
      });
      const staleCloudEntry = makeEntry({
        id: 'e1',
        userId: 'u1',
        clientIdempotencyKey: 'key-1',
        volumeMl: 330,
        clientRevision: 1,
        syncStatus: 'synced',
      });
      const pendingDeleteEntry = makeEntry({
        id: 'e-del',
        userId: 'u1',
        clientIdempotencyKey: 'key-del',
        syncStatus: 'pending_delete',
      });

      const merged = deduplicateSessionsAndEntries(
        { sessions: [localSess], entries: [localEntry, pendingDeleteEntry] },
        { sessions: [cloudSess, otherUserSess], entries: [staleCloudEntry] },
        'u1',
      );

      expect(merged.sessions).toHaveLength(1);
      expect(merged.entries).toHaveLength(1);
      expect(merged.entries[0]?.volumeMl).toBe(500);
    });
  });

  describe('Offline Insights Repository & UI Screens', () => {
    it('loads dashboard offline when remote Supabase fails and surfaces sync metadata', async () => {
      const sessions = new Map<
        string,
        { userId: string; startedAt: string; payloadJson: string }
      >();
      const entries = new Map<
        string,
        { userId: string; sessionId: string; consumedAt: string; payloadJson: string }
      >();
      const queue = new Map<string, SyncQueueRow>();

      const driver: ConsumptionStoreDriver = {
        ensureTables: async () => {},
        listSessionPayloads: async (uid) =>
          Array.from(sessions.values())
            .filter((s) => s.userId === uid)
            .map((s) => s.payloadJson),
        getSessionPayload: async (uid, sid) => sessions.get(`${uid}::${sid}`)?.payloadJson ?? null,
        upsertSessionPayload: async (uid, sid, startedAt, payloadJson) => {
          sessions.set(`${uid}::${sid}`, { userId: uid, startedAt, payloadJson });
        },
        deleteSessionPayload: async () => {},
        listEntryPayloadsForSession: async (uid, sid) =>
          Array.from(entries.values())
            .filter((e) => e.userId === uid && e.sessionId === sid)
            .map((e) => e.payloadJson),
        getEntryPayload: async (uid, eid) => entries.get(`${uid}::${eid}`)?.payloadJson ?? null,
        upsertEntryPayload: async (uid, sid, eid, consumedAt, payloadJson) => {
          entries.set(`${uid}::${eid}`, { userId: uid, sessionId: sid, consumedAt, payloadJson });
        },
        deleteEntryPayload: async () => {},
        listQueueItems: async (uid) => Array.from(queue.values()).filter((q) => q.userId === uid),
        upsertQueueItem: async (item) => {
          queue.set(`${item.userId}::${item.id}`, item);
        },
        deleteQueueItem: async () => {},
        deleteQueueForEntity: async () => {},
        clearUserScope: async () => {},
      };

      const storage = createConsumptionStorage(driver);
      await storage.saveSession(
        makeSession({ id: 'loc-s1', userId: 'u-off', syncStatus: 'pending_create' }),
      );
      await storage.saveEntry(
        makeEntry({
          id: 'loc-e1',
          sessionId: 'loc-s1',
          userId: 'u-off',
          syncStatus: 'pending_create',
        }),
      );
      await storage.enqueueSync({
        id: 'entry:loc-e1',
        userId: 'u-off',
        entityType: 'entry',
        entityId: 'loc-e1',
        operation: 'create',
        idempotencyKey: 'idem-off',
        attempts: 1,
        lastError: 'Offline',
        createdAt: '2026-12-11T12:00:00Z',
      });

      const offlineClient = {
        rpc: jest.fn(async () => ({ data: null, error: { message: 'Network unreachable' } })),
      } as unknown as SupabaseClient;

      const repo = createInsightsRepository({
        storage,
        supabaseClient: offlineClient,
        getLastSyncAt: async () => '2026-12-10T18:00:00Z',
      });

      const snapshot = await repo.loadDashboardAndInsights({
        userId: 'u-off',
        preset: '7d',
        now: new Date('2026-12-11T12:00:00Z'),
      });

      expect(snapshot.overview.totalSessions).toBe(1);
      expect(snapshot.syncSummary.hasLocalUnsyncedRecords).toBe(true);
      expect(snapshot.syncSummary.totalPendingCount).toBe(1);
      expect(snapshot.syncSummary.lastSyncedAt).toBe('2026-12-10T18:00:00Z');
      expect(snapshot.syncSummary.dataSourceLabel).toContain('Offline mode');
    });

    it('renders HomeDashboard and PersonalInsights in both light and dark themes cleanly', async () => {
      useAppSessionStore.setState({
        initialized: true,
        authStatus: 'authenticated',
        emailVerified: true,
        user: { id: 'dash-user', email: 'dash@miko.app' } as never,
        onboardingLoaded: true,
        onboarding: createDefaultOnboardingProgress('dash-user'),
      });

      const homeRender = await render(
        <TestWrapper themeMode="light">
          <HomeDashboardScreen />
        </TestWrapper>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('home-overview-card')).toBeTruthy();
      });
      expect(screen.getByTestId('sync-status-card')).toBeTruthy();
      expect(screen.getByText('No recorded sessions yet')).toBeTruthy();
      await homeRender.unmount();

      // Personal Insights in Espresso dark theme
      const insightsRender = await render(
        <TestWrapper themeMode="dark">
          <PersonalInsightsScreen />
        </TestWrapper>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('insights-total-ethanol')).toBeTruthy();
      });
      expect(screen.getByText('No records in this period')).toBeTruthy();

      // Switch to 30d preset and Custom range
      await fireEvent.press(screen.getByTestId('insights-preset-30d'));
      await fireEvent.press(screen.getByTestId('insights-preset-custom'));
      expect(screen.getByTestId('custom-range-card')).toBeTruthy();
      await insightsRender.unmount();
    });
  });
});
