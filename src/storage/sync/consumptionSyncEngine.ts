import {
  ConsumptionRemoteError,
  createSupabaseConsumptionRepository,
  type RemoteConsumptionRepository,
} from '@/services/consumption/supabaseConsumptionRepository';
import {
  consumptionStorage,
  type ConsumptionStorage,
  type SyncQueueRow,
} from '@/storage/consumptionStorage';
import { recordLastSyncTimestamp } from './syncMetadata';

export interface SyncRunResult {
  ok: boolean;
  reason: 'synced' | 'supabase_not_configured' | 'partial_failure';
  syncedCount: number;
  failedCount: number;
  pendingCount: number;
  message: string;
}

/**
 * Processes pending offline session/entry mutations in dependency order (sessions before entries)
 * with idempotency keys, preserving local drafts on failure and never claiming sync without a server ack.
 */
export async function syncPendingConsumptionQueue(
  userId: string,
  deps: {
    storage?: ConsumptionStorage;
    remote?: RemoteConsumptionRepository;
  } = {},
): Promise<SyncRunResult> {
  const storage = deps.storage ?? consumptionStorage;
  const remote = deps.remote ?? createSupabaseConsumptionRepository();

  const queue = await storage.listQueue(userId);
  if (queue.length === 0) {
    return {
      ok: true,
      reason: 'synced',
      syncedCount: 0,
      failedCount: 0,
      pendingCount: 0,
      message: 'All local consumption records are up to date.',
    };
  }

  if (!remote.isConfigured()) {
    return {
      ok: false,
      reason: 'supabase_not_configured',
      syncedCount: 0,
      failedCount: 0,
      pendingCount: queue.length,
      message:
        'Supabase is not configured. Pending records remain safely stored locally as unsynced drafts.',
    };
  }

  // Ensure parent session creates/updates run before child entry mutations, and entry deletes
  // run before parent session deletes.
  const ordered = sortQueueForSafeExecution(queue);

  let syncedCount = 0;
  let failedCount = 0;

  for (const item of ordered) {
    try {
      await executeQueueItem(item, storage, remote);
      await storage.removeQueueItem(userId, item.id);
      syncedCount += 1;
    } catch (error) {
      failedCount += 1;
      const errorMessage = error instanceof Error ? error.message : 'Unable to synchronize record.';
      const isConflict = error instanceof ConsumptionRemoteError && error.code === 'conflict';

      await storage.enqueueSync({
        ...item,
        attempts: item.attempts + 1,
        lastError: errorMessage,
      });
      await markEntitySyncError(
        item,
        isConflict ? 'conflict' : 'sync_failed',
        errorMessage,
        storage,
      );
    }
  }

  const remaining = await storage.listQueue(userId);
  if (failedCount > 0) {
    return {
      ok: false,
      reason: 'partial_failure',
      syncedCount,
      failedCount,
      pendingCount: remaining.length,
      message: `${syncedCount} synced; ${failedCount} failed and remain preserved locally for retry.`,
    };
  }

  await recordLastSyncTimestamp(userId);
  return {
    ok: true,
    reason: 'synced',
    syncedCount,
    failedCount: 0,
    pendingCount: remaining.length,
    message: `Synchronized ${syncedCount} record(s) with Supabase.`,
  };
}

function sortQueueForSafeExecution(queue: readonly SyncQueueRow[]): SyncQueueRow[] {
  const rank = (item: SyncQueueRow): number => {
    if (item.entityType === 'session' && item.operation !== 'delete') return 1;
    if (item.entityType === 'entry' && item.operation !== 'delete') return 2;
    if (item.entityType === 'entry' && item.operation === 'delete') return 3;
    return 4;
  };
  return [...queue].sort((a, b) => rank(a) - rank(b) || a.createdAt.localeCompare(b.createdAt));
}

async function executeQueueItem(
  item: SyncQueueRow,
  storage: ConsumptionStorage,
  remote: RemoteConsumptionRepository,
): Promise<void> {
  if (item.entityType === 'session') {
    if (item.operation === 'delete') {
      await remote.deleteSession(item.userId, item.entityId);
      await storage.deleteSession(item.userId, item.entityId);
      return;
    }

    const session = await storage.getSession(item.userId, item.entityId);
    if (!session) {
      return;
    }
    await remote.upsertSession(session);
    await storage.saveSession({
      ...session,
      syncStatus: 'synced',
      lastSyncError: null,
    });
    return;
  }

  if (item.operation === 'delete') {
    await remote.deleteEntry(item.userId, item.entityId);
    await storage.deleteEntry(item.userId, item.entityId);
    return;
  }

  const entry = await storage.getEntry(item.userId, item.entityId);
  if (!entry) {
    return;
  }
  await remote.upsertEntry(entry);
  await storage.saveEntry({
    ...entry,
    syncStatus: 'synced',
    lastSyncError: null,
  });
}

async function markEntitySyncError(
  item: SyncQueueRow,
  status: 'sync_failed' | 'conflict',
  message: string,
  storage: ConsumptionStorage,
): Promise<void> {
  if (item.entityType === 'session') {
    const session = await storage.getSession(item.userId, item.entityId);
    if (session) {
      await storage.saveSession({ ...session, syncStatus: status, lastSyncError: message });
    }
    return;
  }

  const entry = await storage.getEntry(item.userId, item.entityId);
  if (entry) {
    await storage.saveEntry({ ...entry, syncStatus: status, lastSyncError: message });
  }
}
