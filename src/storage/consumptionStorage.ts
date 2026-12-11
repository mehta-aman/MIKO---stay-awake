import { calculateSessionTotals } from '@/domain/calculations';
import type {
  ConsumptionEntry,
  ConsumptionSession,
  SessionWithTotals,
} from '@/domain/models/consumption';
import {
  defaultConsumptionDriver,
  type ConsumptionStoreDriver,
  type SyncQueueRow,
} from './consumptionDriver';

export type { ConsumptionStoreDriver, SyncQueueRow };

export interface ConsumptionStorage {
  listSessionsWithTotals(userId: string): Promise<SessionWithTotals[]>;
  getSessionWithTotals(userId: string, sessionId: string): Promise<SessionWithTotals | null>;
  getSession(userId: string, sessionId: string): Promise<ConsumptionSession | null>;
  saveSession(session: ConsumptionSession): Promise<void>;
  deleteSession(userId: string, sessionId: string): Promise<void>;
  getEntry(userId: string, entryId: string): Promise<ConsumptionEntry | null>;
  listEntriesForSession(userId: string, sessionId: string): Promise<ConsumptionEntry[]>;
  saveEntry(entry: ConsumptionEntry): Promise<void>;
  deleteEntry(userId: string, entryId: string): Promise<void>;
  listQueue(userId: string): Promise<SyncQueueRow[]>;
  enqueueSync(item: SyncQueueRow): Promise<void>;
  removeQueueItem(userId: string, queueId: string): Promise<void>;
  clearEntityQueue(
    userId: string,
    entityType: 'session' | 'entry',
    entityId: string,
  ): Promise<void>;
  clearUserRecords(userId: string): Promise<void>;
}

/**
 * Scoped local consumption & offline sync-queue repository backed by Expo SQLite.
 * Enforces strict user_id scoping so local drafts never leak across accounts.
 */
export function createConsumptionStorage(
  driver: ConsumptionStoreDriver = defaultConsumptionDriver,
): ConsumptionStorage {
  let ready = false;

  async function ensureReady() {
    if (!ready) {
      await driver.ensureTables();
      ready = true;
    }
  }

  async function listEntriesForSession(
    userId: string,
    sessionId: string,
  ): Promise<ConsumptionEntry[]> {
    await ensureReady();
    const rawList = await driver.listEntryPayloadsForSession(userId, sessionId);
    const parsed: ConsumptionEntry[] = [];
    for (const raw of rawList) {
      try {
        const entry = JSON.parse(raw) as ConsumptionEntry;
        if (entry.userId === userId && entry.sessionId === sessionId) {
          parsed.push(entry);
        }
      } catch {
        // Ignore malformed local row.
      }
    }
    return parsed;
  }

  return {
    async listSessionsWithTotals(userId: string): Promise<SessionWithTotals[]> {
      await ensureReady();
      const rawSessions = await driver.listSessionPayloads(userId);
      const results: SessionWithTotals[] = [];

      for (const raw of rawSessions) {
        try {
          const session = JSON.parse(raw) as ConsumptionSession;
          if (session.userId !== userId || session.syncStatus === 'pending_delete') {
            continue;
          }
          const entries = await listEntriesForSession(userId, session.id);
          const visibleEntries = entries.filter((e) => e.syncStatus !== 'pending_delete');
          results.push({
            session,
            entries: visibleEntries,
            totals: calculateSessionTotals(entries),
          });
        } catch {
          // Ignore malformed local row.
        }
      }

      return results;
    },

    async getSessionWithTotals(
      userId: string,
      sessionId: string,
    ): Promise<SessionWithTotals | null> {
      await ensureReady();
      const raw = await driver.getSessionPayload(userId, sessionId);
      if (!raw) {
        return null;
      }
      const session = JSON.parse(raw) as ConsumptionSession;
      if (session.userId !== userId) {
        return null;
      }
      const entries = await listEntriesForSession(userId, sessionId);
      const visibleEntries = entries.filter((e) => e.syncStatus !== 'pending_delete');
      return {
        session,
        entries: visibleEntries,
        totals: calculateSessionTotals(entries),
      };
    },

    async getSession(userId: string, sessionId: string): Promise<ConsumptionSession | null> {
      await ensureReady();
      const raw = await driver.getSessionPayload(userId, sessionId);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as ConsumptionSession;
      return parsed.userId === userId ? parsed : null;
    },

    async saveSession(session: ConsumptionSession): Promise<void> {
      await ensureReady();
      await driver.upsertSessionPayload(
        session.userId,
        session.id,
        session.startedAt,
        JSON.stringify(session),
      );
    },

    async deleteSession(userId: string, sessionId: string): Promise<void> {
      await ensureReady();
      await driver.deleteSessionPayload(userId, sessionId);
    },

    async getEntry(userId: string, entryId: string): Promise<ConsumptionEntry | null> {
      await ensureReady();
      const raw = await driver.getEntryPayload(userId, entryId);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as ConsumptionEntry;
      return parsed.userId === userId ? parsed : null;
    },

    listEntriesForSession,

    async saveEntry(entry: ConsumptionEntry): Promise<void> {
      await ensureReady();
      await driver.upsertEntryPayload(
        entry.userId,
        entry.sessionId,
        entry.id,
        entry.consumedAt,
        JSON.stringify(entry),
      );
    },

    async deleteEntry(userId: string, entryId: string): Promise<void> {
      await ensureReady();
      await driver.deleteEntryPayload(userId, entryId);
    },

    async listQueue(userId: string): Promise<SyncQueueRow[]> {
      await ensureReady();
      return driver.listQueueItems(userId);
    },

    async enqueueSync(item: SyncQueueRow): Promise<void> {
      await ensureReady();
      await driver.upsertQueueItem(item);
    },

    async removeQueueItem(userId: string, queueId: string): Promise<void> {
      await ensureReady();
      await driver.deleteQueueItem(userId, queueId);
    },

    async clearEntityQueue(userId, entityType, entityId) {
      await ensureReady();
      await driver.deleteQueueForEntity(userId, entityType, entityId);
    },

    async clearUserRecords(userId: string): Promise<void> {
      await ensureReady();
      await driver.clearUserScope(userId);
    },
  };
}

export const consumptionStorage = createConsumptionStorage();
