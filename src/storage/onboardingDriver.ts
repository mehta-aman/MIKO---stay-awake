import * as SQLite from 'expo-sqlite';

export interface OnboardingStoreDriver {
  ensureTable(): Promise<void>;
  readPayload(scopeKey: string): Promise<string | null>;
  writePayload(scopeKey: string, payloadJson: string, updatedAt: string): Promise<void>;
  deletePayload(scopeKey: string): Promise<void>;
}

const DB_NAME = 'miko_local.db';
let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

export const defaultOnboardingDriver: OnboardingStoreDriver = {
  async ensureTable() {
    const db = await getDatabase();
    await db.execAsync(
      `CREATE TABLE IF NOT EXISTS onboarding_progress (
        scope_key TEXT PRIMARY KEY NOT NULL,
        payload_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
    );
  },

  async readPayload(scopeKey: string) {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ payload_json: string }>(
      'SELECT payload_json FROM onboarding_progress WHERE scope_key = ? LIMIT 1;',
      [scopeKey],
    );
    return row?.payload_json ?? null;
  },

  async writePayload(scopeKey: string, payloadJson: string, updatedAt: string) {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO onboarding_progress (scope_key, payload_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(scope_key) DO UPDATE SET
         payload_json = excluded.payload_json,
         updated_at = excluded.updated_at;`,
      [scopeKey, payloadJson, updatedAt],
    );
  },

  async deletePayload(scopeKey: string) {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM onboarding_progress WHERE scope_key = ?;', [scopeKey]);
  },
};
