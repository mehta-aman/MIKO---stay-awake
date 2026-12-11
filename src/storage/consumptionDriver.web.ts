import type { ConsumptionStoreDriver, SyncQueueRow } from './consumptionDriver';

interface WebConsumptionStore {
  sessions: Record<string, { startedAt: string; payloadJson: string }>;
  entries: Record<string, { sessionId: string; consumedAt: string; payloadJson: string }>;
  queue: SyncQueueRow[];
}

const memoryBuckets = new Map<string, WebConsumptionStore>();

function storageKey(userId: string): string {
  return `miko_consumption_${userId}`;
}

function readBucket(userId: string): WebConsumptionStore {
  if (typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (raw) {
      try {
        return JSON.parse(raw) as WebConsumptionStore;
      } catch {
        // Reset corrupted web preview bucket.
      }
    }
  }
  return memoryBuckets.get(userId) ?? { sessions: {}, entries: {}, queue: [] };
}

function writeBucket(userId: string, bucket: WebConsumptionStore): void {
  memoryBuckets.set(userId, bucket);
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(bucket));
  }
}

/** Web-safe local storage driver for Phase 4 preview without SQLite WASM issues. */
export const defaultConsumptionDriver: ConsumptionStoreDriver = {
  async ensureTables() {},

  async listSessionPayloads(userId) {
    const bucket = readBucket(userId);
    return Object.values(bucket.sessions)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .map((s) => s.payloadJson);
  },

  async getSessionPayload(userId, sessionId) {
    return readBucket(userId).sessions[sessionId]?.payloadJson ?? null;
  },

  async upsertSessionPayload(userId, sessionId, startedAt, payloadJson) {
    const bucket = readBucket(userId);
    bucket.sessions[sessionId] = { startedAt, payloadJson };
    writeBucket(userId, bucket);
  },

  async deleteSessionPayload(userId, sessionId) {
    const bucket = readBucket(userId);
    delete bucket.sessions[sessionId];
    for (const [entryId, entry] of Object.entries(bucket.entries)) {
      if (entry.sessionId === sessionId) {
        delete bucket.entries[entryId];
      }
    }
    writeBucket(userId, bucket);
  },

  async listEntryPayloadsForSession(userId, sessionId) {
    const bucket = readBucket(userId);
    return Object.values(bucket.entries)
      .filter((e) => e.sessionId === sessionId)
      .sort((a, b) => b.consumedAt.localeCompare(a.consumedAt))
      .map((e) => e.payloadJson);
  },

  async getEntryPayload(userId, entryId) {
    return readBucket(userId).entries[entryId]?.payloadJson ?? null;
  },

  async upsertEntryPayload(userId, sessionId, entryId, consumedAt, payloadJson) {
    const bucket = readBucket(userId);
    bucket.entries[entryId] = { sessionId, consumedAt, payloadJson };
    writeBucket(userId, bucket);
  },

  async deleteEntryPayload(userId, entryId) {
    const bucket = readBucket(userId);
    delete bucket.entries[entryId];
    writeBucket(userId, bucket);
  },

  async listQueueItems(userId) {
    return [...readBucket(userId).queue].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async upsertQueueItem(item) {
    const bucket = readBucket(item.userId);
    const idx = bucket.queue.findIndex((q) => q.id === item.id);
    if (idx >= 0) {
      bucket.queue[idx] = item;
    } else {
      bucket.queue.push(item);
    }
    writeBucket(item.userId, bucket);
  },

  async deleteQueueItem(userId, queueId) {
    const bucket = readBucket(userId);
    bucket.queue = bucket.queue.filter((q) => q.id !== queueId);
    writeBucket(userId, bucket);
  },

  async deleteQueueForEntity(userId, entityType, entityId) {
    const bucket = readBucket(userId);
    bucket.queue = bucket.queue.filter(
      (q) => !(q.entityType === entityType && q.entityId === entityId),
    );
    writeBucket(userId, bucket);
  },

  async clearUserScope(userId) {
    memoryBuckets.delete(userId);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(storageKey(userId));
    }
  },
};
