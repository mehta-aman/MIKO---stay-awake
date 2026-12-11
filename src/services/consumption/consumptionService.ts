import { computeConsumptionEntryMetrics } from '@/domain/calculations';
import type { BeverageDetail, BeverageSummary } from '@/domain/models/catalogue';
import type {
  ConsumptionEntry,
  ConsumptionSession,
  SessionWithTotals,
} from '@/domain/models/consumption';
import {
  consumptionEntryInputSchema,
  startSessionSchema,
  updateConsumptionEntrySchema,
  type ConsumptionEntryCreateInput,
  type ConsumptionEntryUpdateInput,
  type StartSessionInput,
} from '@/domain/validation/consumption';
import { consumptionStorage, type ConsumptionStorage } from '@/storage/consumptionStorage';
import {
  syncPendingConsumptionQueue,
  type SyncRunResult,
} from '@/storage/sync/consumptionSyncEngine';
import type { RemoteConsumptionRepository } from './supabaseConsumptionRepository';
import { generateUuid } from '@/utils/uuid';

export interface ConsumptionServiceDependencies {
  storage?: ConsumptionStorage;
  remote?: RemoteConsumptionRepository;
}

export interface AddBeverageEntryFromCatalogueParams {
  userId: string;
  sessionId: string;
  beverage: Pick<
    BeverageSummary,
    | 'id'
    | 'productName'
    | 'variantName'
    | 'brand'
    | 'category'
    | 'abvPercentage'
    | 'verificationStatus'
  > & { source?: Pick<BeverageDetail['source'], 'sourceName'> };
  volumeMl: number;
  overrideAbvPercentage?: number | null;
  consumedAt?: string;
  notes?: string | null;
}

export function createConsumptionService(deps: ConsumptionServiceDependencies = {}) {
  const storage = deps.storage ?? consumptionStorage;

  async function trySync(userId: string): Promise<SyncRunResult> {
    return syncPendingConsumptionQueue(userId, {
      storage,
      remote: deps.remote,
    });
  }

  return {
    async listSessions(userId: string): Promise<SessionWithTotals[]> {
      return storage.listSessionsWithTotals(userId);
    },

    async getSessionDetail(userId: string, sessionId: string): Promise<SessionWithTotals | null> {
      return storage.getSessionWithTotals(userId, sessionId);
    },

    async getEntryDetail(userId: string, entryId: string): Promise<ConsumptionEntry | null> {
      return storage.getEntry(userId, entryId);
    },

    async startSession(
      userId: string,
      input: StartSessionInput = {},
    ): Promise<{ session: ConsumptionSession; sync: SyncRunResult }> {
      const parsed = startSessionSchema.parse(input);
      const now = new Date().toISOString();
      const id = generateUuid();

      const session: ConsumptionSession = {
        id,
        userId,
        title: parsed.title?.trim() || null,
        startedAt: parsed.startedAt ?? now,
        endedAt: null,
        status: 'active',
        clientRevision: 1,
        syncStatus: 'pending_create',
        lastSyncError: null,
        createdAt: now,
        updatedAt: now,
      };

      await storage.saveSession(session);
      await storage.enqueueSync({
        id: `session:${id}`,
        userId,
        entityType: 'session',
        entityId: id,
        operation: 'create',
        idempotencyKey: id,
        attempts: 0,
        lastError: null,
        createdAt: now,
      });

      const sync = await trySync(userId);
      const latest = (await storage.getSession(userId, id)) ?? session;
      return { session: latest, sync };
    },

    async completeSession(
      userId: string,
      sessionId: string,
    ): Promise<{ session: ConsumptionSession; sync: SyncRunResult }> {
      const existing = await storage.getSession(userId, sessionId);
      if (!existing) {
        throw new Error('Session could not be found.');
      }
      const now = new Date().toISOString();
      const updated: ConsumptionSession = {
        ...existing,
        status: 'completed',
        endedAt: now,
        clientRevision: existing.clientRevision + 1,
        syncStatus: existing.syncStatus === 'pending_create' ? 'pending_create' : 'pending_update',
        updatedAt: now,
      };

      await storage.saveSession(updated);
      await storage.enqueueSync({
        id: `session:${sessionId}`,
        userId,
        entityType: 'session',
        entityId: sessionId,
        operation: updated.syncStatus === 'pending_create' ? 'create' : 'update',
        idempotencyKey: sessionId,
        attempts: 0,
        lastError: null,
        createdAt: now,
      });

      const sync = await trySync(userId);
      const latest = (await storage.getSession(userId, sessionId)) ?? updated;
      return { session: latest, sync };
    },

    async addEntry(
      userId: string,
      rawInput: ConsumptionEntryCreateInput,
    ): Promise<{ entry: ConsumptionEntry; sync: SyncRunResult }> {
      const parsed = consumptionEntryInputSchema.parse(rawInput);

      const parentSession = await storage.getSession(userId, parsed.sessionId);
      if (!parentSession || parentSession.userId !== userId) {
        throw new Error('Parent consumption session was not found for this account.');
      }

      const calc = computeConsumptionEntryMetrics(parsed.volumeMl, parsed.abvPercentageSnapshot);
      if (!calc.ok) {
        throw new Error(calc.message);
      }

      const now = new Date().toISOString();
      const id = generateUuid();
      const idempotencyKey = generateUuid();

      const entry: ConsumptionEntry = {
        id,
        sessionId: parsed.sessionId,
        userId,
        beverageId: parsed.beverageId,
        beverageNameSnapshot: parsed.beverageNameSnapshot,
        brandNameSnapshot: parsed.brandNameSnapshot ?? null,
        categoryNameSnapshot: parsed.categoryNameSnapshot ?? null,
        abvPercentageSnapshot: calc.abvPercentage,
        sourceNameSnapshot: parsed.sourceNameSnapshot ?? null,
        verificationStatusSnapshot: parsed.verificationStatusSnapshot,
        volumeMl: calc.volumeMl,
        ethanolGrams: calc.ethanolGrams,
        ethanolGramsExact: calc.ethanolGramsExact,
        alcoholCalories: calc.alcoholCalories,
        alcoholCaloriesExact: calc.alcoholCaloriesExact,
        calculationVersion: calc.calculationVersion,
        consumedAt: parsed.consumedAt,
        notes: parsed.notes ?? null,
        clientIdempotencyKey: idempotencyKey,
        clientRevision: 1,
        syncStatus: 'pending_create',
        lastSyncError: null,
        createdAt: now,
        updatedAt: now,
      };

      await storage.saveEntry(entry);
      await storage.enqueueSync({
        id: `entry:${id}`,
        userId,
        entityType: 'entry',
        entityId: id,
        operation: 'create',
        idempotencyKey,
        attempts: 0,
        lastError: null,
        createdAt: now,
      });

      const sync = await trySync(userId);
      const latest = (await storage.getEntry(userId, id)) ?? entry;
      return { entry: latest, sync };
    },

    async addEntryFromBeverage(
      params: AddBeverageEntryFromCatalogueParams,
    ): Promise<{ entry: ConsumptionEntry; sync: SyncRunResult }> {
      const abv =
        params.beverage.abvPercentage !== null
          ? params.beverage.abvPercentage
          : params.overrideAbvPercentage;

      if (abv === null || abv === undefined) {
        throw new Error('A valid ABV percentage is required before recording this beverage.');
      }

      const isUsingManualAbv = params.beverage.abvPercentage === null;
      const snapshotName = params.beverage.variantName
        ? `${params.beverage.productName} (${params.beverage.variantName})`
        : params.beverage.productName;

      return this.addEntry(params.userId, {
        sessionId: params.sessionId,
        beverageId: params.beverage.id,
        beverageNameSnapshot: snapshotName,
        brandNameSnapshot: params.beverage.brand.name,
        categoryNameSnapshot: params.beverage.category.name,
        abvPercentageSnapshot: abv,
        sourceNameSnapshot: params.beverage.source?.sourceName ?? null,
        verificationStatusSnapshot: isUsingManualAbv
          ? 'unverified'
          : params.beverage.verificationStatus,
        volumeMl: params.volumeMl,
        consumedAt: params.consumedAt ?? new Date().toISOString(),
        notes: params.notes ?? null,
      });
    },

    async updateEntry(
      userId: string,
      entryId: string,
      rawUpdate: ConsumptionEntryUpdateInput,
    ): Promise<{ entry: ConsumptionEntry; sync: SyncRunResult }> {
      const parsed = updateConsumptionEntrySchema.parse(rawUpdate);
      const existing = await storage.getEntry(userId, entryId);
      if (!existing || existing.userId !== userId) {
        throw new Error('Consumption entry was not found.');
      }

      const calc = computeConsumptionEntryMetrics(parsed.volumeMl, parsed.abvPercentageSnapshot);
      if (!calc.ok) {
        throw new Error(calc.message);
      }

      const now = new Date().toISOString();
      const nextSyncStatus =
        existing.syncStatus === 'pending_create' ? 'pending_create' : 'pending_update';

      const updated: ConsumptionEntry = {
        ...existing,
        volumeMl: calc.volumeMl,
        abvPercentageSnapshot: calc.abvPercentage,
        ethanolGrams: calc.ethanolGrams,
        ethanolGramsExact: calc.ethanolGramsExact,
        alcoholCalories: calc.alcoholCalories,
        alcoholCaloriesExact: calc.alcoholCaloriesExact,
        calculationVersion: calc.calculationVersion,
        consumedAt: parsed.consumedAt,
        notes: parsed.notes ?? null,
        clientRevision: existing.clientRevision + 1,
        syncStatus: nextSyncStatus,
        lastSyncError: null,
        updatedAt: now,
      };

      await storage.saveEntry(updated);
      await storage.enqueueSync({
        id: `entry:${entryId}`,
        userId,
        entityType: 'entry',
        entityId: entryId,
        operation: nextSyncStatus === 'pending_create' ? 'create' : 'update',
        idempotencyKey: existing.clientIdempotencyKey,
        attempts: 0,
        lastError: null,
        createdAt: now,
      });

      const sync = await trySync(userId);
      const latest = (await storage.getEntry(userId, entryId)) ?? updated;
      return { entry: latest, sync };
    },

    async deleteEntry(userId: string, entryId: string): Promise<{ sync: SyncRunResult }> {
      const existing = await storage.getEntry(userId, entryId);
      if (!existing || existing.userId !== userId) {
        throw new Error('Consumption entry was not found.');
      }

      if (existing.syncStatus === 'pending_create') {
        await storage.clearEntityQueue(userId, 'entry', entryId);
        await storage.deleteEntry(userId, entryId);
        return {
          sync: {
            ok: true,
            reason: 'synced',
            syncedCount: 0,
            failedCount: 0,
            pendingCount: (await storage.listQueue(userId)).length,
            message: 'Local draft removed.',
          },
        };
      }

      const now = new Date().toISOString();
      await storage.saveEntry({
        ...existing,
        syncStatus: 'pending_delete',
        updatedAt: now,
      });
      await storage.enqueueSync({
        id: `entry:${entryId}`,
        userId,
        entityType: 'entry',
        entityId: entryId,
        operation: 'delete',
        idempotencyKey: existing.clientIdempotencyKey,
        attempts: 0,
        lastError: null,
        createdAt: now,
      });

      const sync = await trySync(userId);
      return { sync };
    },

    async syncPending(userId: string): Promise<SyncRunResult> {
      return trySync(userId);
    },
  };
}

export const consumptionService = createConsumptionService();
