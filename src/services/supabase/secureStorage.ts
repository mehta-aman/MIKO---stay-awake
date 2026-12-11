import * as SecureStore from 'expo-secure-store';

/**
 * Maximum chunk size safely below expo-secure-store's 2048-byte entry limit on iOS/Android.
 */
const CHUNK_SIZE = 1800;
const CHUNK_COUNT_SUFFIX = '__chunks';
const CHUNK_ITEM_SUFFIX = '__chunk_';

export interface SecureStorageBackend {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export interface SupabaseStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/**
 * Sanitize storage keys to comply with SecureStore allowed characters ([A-Za-z0-9._-]).
 */
function sanitizeKey(rawKey: string): string {
  return rawKey.replace(/[^A-Za-z0-9._-]/g, '_');
}

/**
 * Creates a chunk-aware SecureStore adapter compatible with @supabase/supabase-js.
 * Splits oversized session payloads across encrypted chunks and cleans up stale chunks.
 */
export function createSecureStoreAdapter(
  backend: SecureStorageBackend = SecureStore,
): SupabaseStorageAdapter {
  async function clearChunks(baseKey: string, count: number): Promise<void> {
    const deletions: Promise<void>[] = [];
    for (let index = 0; index < count; index += 1) {
      deletions.push(backend.deleteItemAsync(`${baseKey}${CHUNK_ITEM_SUFFIX}${index}`));
    }
    deletions.push(backend.deleteItemAsync(`${baseKey}${CHUNK_COUNT_SUFFIX}`));
    await Promise.all(deletions);
  }

  return {
    async getItem(key: string): Promise<string | null> {
      const safeKey = sanitizeKey(key);
      const chunkCountRaw = await backend.getItemAsync(`${safeKey}${CHUNK_COUNT_SUFFIX}`);

      if (chunkCountRaw !== null) {
        const count = Number.parseInt(chunkCountRaw, 10);
        if (!Number.isFinite(count) || count <= 0) {
          return null;
        }
        const parts = await Promise.all(
          Array.from({ length: count }, (_, idx) =>
            backend.getItemAsync(`${safeKey}${CHUNK_ITEM_SUFFIX}${idx}`),
          ),
        );
        if (parts.some((part) => part === null)) {
          return null;
        }
        return parts.join('');
      }

      return backend.getItemAsync(safeKey);
    },

    async setItem(key: string, value: string): Promise<void> {
      const safeKey = sanitizeKey(key);

      // Remove any prior chunked or direct value before writing the new payload.
      const prevCountRaw = await backend.getItemAsync(`${safeKey}${CHUNK_COUNT_SUFFIX}`);
      if (prevCountRaw !== null) {
        const prevCount = Number.parseInt(prevCountRaw, 10);
        if (Number.isFinite(prevCount) && prevCount > 0) {
          await clearChunks(safeKey, prevCount);
        }
      }

      if (value.length <= CHUNK_SIZE) {
        await backend.setItemAsync(safeKey, value);
        return;
      }

      await backend.deleteItemAsync(safeKey);
      const chunks: string[] = [];
      for (let offset = 0; offset < value.length; offset += CHUNK_SIZE) {
        chunks.push(value.slice(offset, offset + CHUNK_SIZE));
      }

      await Promise.all(
        chunks.map((chunk, idx) =>
          backend.setItemAsync(`${safeKey}${CHUNK_ITEM_SUFFIX}${idx}`, chunk),
        ),
      );
      await backend.setItemAsync(`${safeKey}${CHUNK_COUNT_SUFFIX}`, String(chunks.length));
    },

    async removeItem(key: string): Promise<void> {
      const safeKey = sanitizeKey(key);
      const chunkCountRaw = await backend.getItemAsync(`${safeKey}${CHUNK_COUNT_SUFFIX}`);
      if (chunkCountRaw !== null) {
        const count = Number.parseInt(chunkCountRaw, 10);
        if (Number.isFinite(count) && count > 0) {
          await clearChunks(safeKey, count);
        } else {
          await backend.deleteItemAsync(`${safeKey}${CHUNK_COUNT_SUFFIX}`);
        }
      }
      await backend.deleteItemAsync(safeKey);
    },
  };
}

export const secureStoreAdapter = createSecureStoreAdapter();
