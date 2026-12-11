import { secureStoreAdapter } from '@/services/supabase/secureStorage';

function getSyncKey(userId: string): string {
  return `miko_last_sync_at_${userId}`;
}

export async function getLastSyncTimestamp(userId: string): Promise<string | null> {
  try {
    return await secureStoreAdapter.getItem(getSyncKey(userId));
  } catch {
    return null;
  }
}

export async function recordLastSyncTimestamp(
  userId: string,
  isoTimestamp: string = new Date().toISOString(),
): Promise<void> {
  try {
    await secureStoreAdapter.setItem(getSyncKey(userId), isoTimestamp);
  } catch {
    // Ignore persistence failure on test/restricted runtimes.
  }
}
