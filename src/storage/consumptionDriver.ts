import * as SQLite from 'expo-sqlite';

export interface SyncQueueRow {
  id: string;
  userId: string;
  entityType: 'session' | 'entry';
  entityId: string;
  operation: 'create' | 'update' | 'delete';
  idempotencyKey: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
}

export interface ConsumptionStoreDriver {
  ensureTables(): Promise<void>;
  listSessionPayloads(userId: string): Promise<string[]>;
  getSessionPayload(userId: string, sessionId: string): Promise<string | null>;
  upsertSessionPayload(
    userId: string,
    sessionId: string,
    startedAt: string,
    payloadJson: string,
  ): Promise<void>;
  deleteSessionPayload(userId: string, sessionId: string): Promise<void>;
  listEntryPayloadsForSession(userId: string, sessionId: string): Promise<string[]>;
  getEntryPayload(userId: string, entryId: string): Promise<string | null>;
  upsertEntryPayload(
    userId: string,
    sessionId: string,
    entryId: string,
    consumedAt: string,
    payloadJson: string,
  ): Promise<void>;
  deleteEntryPayload(userId: string, entryId: string): Promise<void>;
  listQueueItems(userId: string): Promise<SyncQueueRow[]>;
  upsertQueueItem(item: SyncQueueRow): Promise<void>;
  deleteQueueItem(userId: string, queueId: string): Promise<void>;
  deleteQueueForEntity(
    userId: string,
    entityType: 'session' | 'entry',
    entityId: string,
  ): Promise<void>;
  clearUserScope(userId: string): Promise<void>;
}

const DB_NAME = 'miko_local.db';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

export const defaultConsumptionDriver: ConsumptionStoreDriver = {
  async ensureTables() {
    const db = await getDatabase();
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS local_consumption_sessions (
        id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        started_at TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        PRIMARY KEY (id, user_id)
      );
      CREATE TABLE IF NOT EXISTS local_consumption_entries (
        id TEXT NOT NULL,
        session_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        consumed_at TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        PRIMARY KEY (id, user_id)
      );
      CREATE TABLE IF NOT EXISTS local_sync_queue (
        id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        created_at TEXT NOT NULL,
        PRIMARY KEY (id, user_id)
      );
    `);
  },

  async listSessionPayloads(userId) {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ payload_json: string }>(
      'SELECT payload_json FROM local_consumption_sessions WHERE user_id = ? ORDER BY started_at DESC;',
      [userId],
    );
    return rows.map((r) => r.payload_json);
  },

  async getSessionPayload(userId, sessionId) {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ payload_json: string }>(
      'SELECT payload_json FROM local_consumption_sessions WHERE user_id = ? AND id = ? LIMIT 1;',
      [userId, sessionId],
    );
    return row?.payload_json ?? null;
  },

  async upsertSessionPayload(userId, sessionId, startedAt, payloadJson) {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO local_consumption_sessions (id, user_id, started_at, payload_json)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id, user_id) DO UPDATE SET
         started_at = excluded.started_at,
         payload_json = excluded.payload_json;`,
      [sessionId, userId, startedAt, payloadJson],
    );
  },

  async deleteSessionPayload(userId, sessionId) {
    const db = await getDatabase();
    await db.runAsync(
      'DELETE FROM local_consumption_entries WHERE user_id = ? AND session_id = ?;',
      [userId, sessionId],
    );
    await db.runAsync('DELETE FROM local_consumption_sessions WHERE user_id = ? AND id = ?;', [
      userId,
      sessionId,
    ]);
  },

  async listEntryPayloadsForSession(userId, sessionId) {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ payload_json: string }>(
      'SELECT payload_json FROM local_consumption_entries WHERE user_id = ? AND session_id = ? ORDER BY consumed_at DESC;',
      [userId, sessionId],
    );
    return rows.map((r) => r.payload_json);
  },

  async getEntryPayload(userId, entryId) {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ payload_json: string }>(
      'SELECT payload_json FROM local_consumption_entries WHERE user_id = ? AND id = ? LIMIT 1;',
      [userId, entryId],
    );
    return row?.payload_json ?? null;
  },

  async upsertEntryPayload(userId, sessionId, entryId, consumedAt, payloadJson) {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO local_consumption_entries (id, session_id, user_id, consumed_at, payload_json)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id, user_id) DO UPDATE SET
         session_id = excluded.session_id,
         consumed_at = excluded.consumed_at,
         payload_json = excluded.payload_json;`,
      [entryId, sessionId, userId, consumedAt, payloadJson],
    );
  },

  async deleteEntryPayload(userId, entryId) {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM local_consumption_entries WHERE user_id = ? AND id = ?;', [
      userId,
      entryId,
    ]);
  },

  async listQueueItems(userId) {
    const db = await getDatabase();
    return db.getAllAsync<SyncQueueRow>(
      `SELECT
        id,
        user_id AS userId,
        entity_type AS entityType,
        entity_id AS entityId,
        operation,
        idempotency_key AS idempotencyKey,
        attempts,
        last_error AS lastError,
        created_at AS createdAt
       FROM local_sync_queue
       WHERE user_id = ?
       ORDER BY created_at ASC;`,
      [userId],
    );
  },

  async upsertQueueItem(item) {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO local_sync_queue (
        id, user_id, entity_type, entity_id, operation, idempotency_key, attempts, last_error, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id, user_id) DO UPDATE SET
        operation = excluded.operation,
        attempts = excluded.attempts,
        last_error = excluded.last_error;`,
      [
        item.id,
        item.userId,
        item.entityType,
        item.entityId,
        item.operation,
        item.idempotencyKey,
        item.attempts,
        item.lastError,
        item.createdAt,
      ],
    );
  },

  async deleteQueueItem(userId, queueId) {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM local_sync_queue WHERE user_id = ? AND id = ?;', [
      userId,
      queueId,
    ]);
  },

  async deleteQueueForEntity(userId, entityType, entityId) {
    const db = await getDatabase();
    await db.runAsync(
      'DELETE FROM local_sync_queue WHERE user_id = ? AND entity_type = ? AND entity_id = ?;',
      [userId, entityType, entityId],
    );
  },

  async clearUserScope(userId) {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM local_sync_queue WHERE user_id = ?;', [userId]);
    await db.runAsync('DELETE FROM local_consumption_entries WHERE user_id = ?;', [userId]);
    await db.runAsync('DELETE FROM local_consumption_sessions WHERE user_id = ?;', [userId]);
  },
};
