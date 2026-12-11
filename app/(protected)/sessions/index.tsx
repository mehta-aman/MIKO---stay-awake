import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  StatusBadge,
} from '@/components';
import { ProtectedBottomNav } from '@/components/insights/ProtectedBottomNav';
import { formatAlcoholCalories, formatEthanolGrams } from '@/domain/calculations';
import { useSessionHistory, useSyncConsumptionQueue } from '@/hooks/useConsumption';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { useMikoTheme } from '@/theme';

function formatSessionDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * Displays previous and active drinking sessions sorted newest-first with sync indicators.
 */
export default function SessionHistoryScreen() {
  const router = useRouter();
  const { theme } = useMikoTheme();
  const user = useAppSessionStore((state) => state.user);

  const historyQuery = useSessionHistory(user?.id);
  const syncMutation = useSyncConsumptionQueue(user?.id);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const sessions = historyQuery.data ?? [];
  const hasAnyUnsynced = sessions.some(
    (s) => s.session.syncStatus !== 'synced' || s.totals.hasUnsyncedEntries,
  );

  const handleSyncAll = async () => {
    try {
      const res = await syncMutation.mutateAsync();
      setSyncMessage(res.message);
    } catch (error) {
      setSyncMessage(error instanceof Error ? error.message : 'Unable to sync local records.');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScreenContainer testID="session-history-screen" edges={['top']}>
        <ScreenHeader
          title="Session History"
          subtitle="Personal consumption occasions"
          onBack={() => router.replace('/(protected)/home' as never)}
        />

        <PrimaryButton
          label="Start new session"
          onPress={() => router.push('/(protected)/sessions/start' as never)}
          fullWidth
          size="lg"
          testID="history-start-session-button"
        />

        {hasAnyUnsynced ? (
          <MikoCard tone="accent" elevation="none">
            <View style={styles.syncBanner}>
              <StatusBadge status="missing" label="Unsynced offline drafts" />
              <MikoCaption tone="primary">
                One or more local sessions or entries are waiting for cloud sync.
              </MikoCaption>
              <SecondaryButton
                label={syncMutation.isPending ? 'Syncing...' : 'Sync now'}
                onPress={handleSyncAll}
                loading={syncMutation.isPending}
                testID="history-sync-button"
              />
              {syncMessage ? <MikoCaption tone="accent">{syncMessage}</MikoCaption> : null}
            </View>
          </MikoCard>
        ) : null}

        {historyQuery.isLoading ? (
          <LoadingState message="Loading your sessions..." />
        ) : historyQuery.isError ? (
          <ErrorState
            title="Could not load session history"
            message={historyQuery.error.message}
            onRetry={() => void historyQuery.refetch()}
          />
        ) : sessions.length === 0 ? (
          <EmptyState
            title="No sessions recorded yet"
            description="Start a session whenever you want to record beverages and track your total ethanol."
            actionLabel="Start a session"
            onAction={() => router.push('/(protected)/sessions/start' as never)}
          />
        ) : (
          <View style={styles.list}>
            {sessions.map(({ session, totals }) => {
              const unsynced = session.syncStatus !== 'synced' || totals.hasUnsyncedEntries;
              return (
                <Pressable
                  key={session.id}
                  onPress={() => router.push(`/(protected)/sessions/${session.id}` as never)}
                  accessibilityRole="button"
                  accessibilityLabel={`${session.title ?? 'Consumption session'}, ${totals.entryCount} entries`}
                  style={({ pressed }) => ({
                    opacity: pressed ? theme.motion.pressedOpacity : 1,
                  })}
                  testID={`history-session-card-${session.id}`}
                >
                  <MikoCard>
                    <View style={styles.rowTop}>
                      <View style={styles.titleCol}>
                        <MikoHeading level="h3">
                          {session.title ?? 'Consumption Session'}
                        </MikoHeading>
                        <MikoCaption>{formatSessionDate(session.startedAt)}</MikoCaption>
                      </View>
                      <StatusBadge
                        status={unsynced ? 'missing' : 'verified'}
                        label={unsynced ? 'Unsynced' : session.status}
                      />
                    </View>

                    <View style={styles.rowBottom}>
                      <MikoText variant="label" tone="accent">
                        {formatEthanolGrams(totals.totalEthanolGrams)}
                      </MikoText>
                      <MikoCaption>
                        {totals.entryCount} drink(s) · {totals.totalVolumeMl} ml ·{' '}
                        {formatAlcoholCalories(totals.totalAlcoholCalories)}
                      </MikoCaption>
                    </View>
                  </MikoCard>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScreenContainer>
      <ProtectedBottomNav activeKey="sessions" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  syncBanner: {
    gap: 8,
  },
  list: {
    gap: 12,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  titleCol: {
    flex: 1,
    gap: 2,
  },
  rowBottom: {
    marginTop: 10,
    gap: 2,
  },
});
