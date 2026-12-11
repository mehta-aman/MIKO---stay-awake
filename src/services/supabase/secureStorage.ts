import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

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

const memoryFallbackStore = new Map<string, string>();

const webFallbackBackend: SecureStorageBackend = {
  async getItemAsync(key: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(`miko_web_preview_${key}`);
    }
    return memoryFallbackStore.get(key) ?? null;
  },
  async setItemAsync(key: string, value: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`miko_web_preview_${key}`, value);
      return;
    }
    memoryFallbackStore.set(key, value);
  },
  async deleteItemAsync(key: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(`miko_web_preview_${key}`);
      return;
    }
    memoryFallbackStore.delete(key);
  },
};

function getDefaultBackend(): SecureStorageBackend {
  return Platform.OS === 'web' ? webFallbackBackend : SecureStore;
}

/**
 * Sanitize storage keys to comply with SecureStore allowed characters ([A-Za-z0-9._-]).
 */
function sanitizeKey(rawKey: string): string {
  return rawKey.replace(/[^A-Za-z0-9._-]/g, '_');
}

/**
 * Creates a chunk-aware SecureStore adapter compatible with @supabase/supabase-js.
 * Native mobile builds always use encrypted expo-secure-store; web dev preview falls back safely.
 */
export function createSecureStoreAdapter(
  backend: SecureStorageBackend = getDefaultBackend(),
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
