import type { BeverageVerificationStatus } from './catalogue';

export type ConsumptionSessionStatus = 'active' | 'completed' | 'archived';

export type LocalSyncStatus =
  'synced' | 'pending_create' | 'pending_update' | 'pending_delete' | 'sync_failed' | 'conflict';

export interface ConsumptionSession {
  id: string;
  userId: string;
  title: string | null;
  startedAt: string;
  endedAt: string | null;
  status: ConsumptionSessionStatus;
  clientRevision: number;
  syncStatus: LocalSyncStatus;
  lastSyncError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConsumptionEntry {
  id: string;
  sessionId: string;
  userId: string;
  beverageId: string | null;
  beverageNameSnapshot: string;
  brandNameSnapshot: string | null;
  categoryNameSnapshot: string | null;
  abvPercentageSnapshot: number;
  sourceNameSnapshot: string | null;
  verificationStatusSnapshot: BeverageVerificationStatus;
  volumeMl: number;
  ethanolGrams: number;
  ethanolGramsExact: string;
  alcoholCalories: number;
  alcoholCaloriesExact: string;
  calculationVersion: string;
  consumedAt: string;
  notes: string | null;
  clientIdempotencyKey: string;
  clientRevision: number;
  syncStatus: LocalSyncStatus;
  lastSyncError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionTotals {
  entryCount: number;
  totalVolumeMl: number;
  totalVolumeMlExact: string;
  totalEthanolGrams: number;
  totalEthanolGramsExact: string;
  totalAlcoholCalories: number;
  totalAlcoholCaloriesExact: string;
  hasUnsyncedEntries: boolean;
}

export interface SessionWithTotals {
  session: ConsumptionSession;
  entries: readonly ConsumptionEntry[];
  totals: SessionTotals;
}
