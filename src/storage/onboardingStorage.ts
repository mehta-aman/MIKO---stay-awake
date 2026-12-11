import * as SQLite from 'expo-sqlite';

import {
  createDefaultOnboardingProgress,
  type OnboardingProgress,
} from '@/domain/models/onboarding';

const DB_NAME = 'miko_local.db';

export interface OnboardingStoreDriver {
  ensureTable(): Promise<void>;
  readPayload(scopeKey: string): Promise<string | null>;
  writePayload(scopeKey: string, payloadJson: string, updatedAt: string): Promise<void>;
  deletePayload(scopeKey: string): Promise<void>;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

const sqliteDriver: OnboardingStoreDriver = {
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

export interface OnboardingStorage {
  load(scopeKey: string): Promise<OnboardingProgress>;
  save(progress: OnboardingProgress): Promise<void>;
  clear(scopeKey: string): Promise<void>;
}

/**
 * Creates a persistent onboarding progress store backed by expo-sqlite (or an injected driver in tests).
 */
export function createOnboardingStorage(
  driver: OnboardingStoreDriver = sqliteDriver,
): OnboardingStorage {
  let initialized = false;

  async function ensureReady() {
    if (!initialized) {
      await driver.ensureTable();
      initialized = true;
    }
  }

  return {
    async load(scopeKey: string): Promise<OnboardingProgress> {
      await ensureReady();
      const raw = await driver.readPayload(scopeKey);
      if (!raw) {
        return createDefaultOnboardingProgress(scopeKey);
      }

      try {
        const parsed = JSON.parse(raw) as Partial<OnboardingProgress>;
        const defaults = createDefaultOnboardingProgress(scopeKey);
        return {
          ...defaults,
          ...parsed,
          scopeKey,
          preferences: {
            ...defaults.preferences,
            ...(parsed.preferences ?? {}),
          },
          consents: {
            ...defaults.consents,
            ...(parsed.consents ?? {}),
          },
        };
      } catch {
        return createDefaultOnboardingProgress(scopeKey);
      }
    },

    async save(progress: OnboardingProgress): Promise<void> {
      await ensureReady();
      const next: OnboardingProgress = {
        ...progress,
        updatedAt: new Date().toISOString(),
      };
      await driver.writePayload(next.scopeKey, JSON.stringify(next), next.updatedAt);
    },

    async clear(scopeKey: string): Promise<void> {
      await ensureReady();
      await driver.deletePayload(scopeKey);
    },
  };
}

export const onboardingStorage = createOnboardingStorage();
