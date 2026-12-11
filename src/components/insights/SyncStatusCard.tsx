import { StyleSheet, View } from 'react-native';

import { MikoCaption, MikoCard, MikoLabel, SecondaryButton, StatusBadge } from '@/components';
import type { InsightsSyncSummary } from '@/domain/models/insights';

export interface SyncStatusCardProps {
  syncSummary: InsightsSyncSummary;
  syncing: boolean;
  syncFeedback?: string | null;
  onRetrySync: () => void;
}

/**
 * Transparently discloses local vs. cloud synchronization status, last sync timestamp,
 * pending local record counts, and manual retry action.
 */
export function SyncStatusCard({
  syncSummary,
  syncing,
  syncFeedback,
  onRetrySync,
}: SyncStatusCardProps) {
  const badgeVariant = syncSummary.hasLocalUnsyncedRecords
    ? 'missing'
    : syncSummary.remoteConfigured
      ? 'verified'
      : 'estimated';

  const formattedLastSync = syncSummary.lastSyncedAt
    ? new Date(syncSummary.lastSyncedAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Not synced yet';

  return (
    <MikoCard tone="subtle" elevation="none" testID="sync-status-card">
      <View style={styles.stack}>
        <View style={styles.rowBetween}>
          <MikoLabel>Synchronization Status</MikoLabel>
          <StatusBadge status={badgeVariant} label={syncSummary.dataSourceLabel} />
        </View>
        <MikoCaption>Last successful sync: {formattedLastSync}</MikoCaption>
        <MikoCaption>
          Pending local records: {syncSummary.totalPendingCount} ({syncSummary.pendingSessionCount}{' '}
          session(s), {syncSummary.pendingEntryCount} entry/entries)
        </MikoCaption>
        {syncSummary.hasLocalUnsyncedRecords || !syncSummary.remoteConfigured ? (
          <SecondaryButton
            label={syncing ? 'Retrying sync...' : 'Retry synchronization'}
            onPress={onRetrySync}
            loading={syncing}
            testID="retry-sync-button"
          />
        ) : null}
        {syncFeedback ? (
          <MikoCaption tone="accent" accessibilityLiveRegion="polite">
            {syncFeedback}
          </MikoCaption>
        ) : null}
      </View>
    </MikoCard>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 6,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
});
