import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  EmptyState,
  ErrorState,
  LoadingState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoLabel,
  MikoSection,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  StatusBadge,
} from '@/components';
import { formatAlcoholCalories, formatEthanolGrams } from '@/domain/calculations';
import {
  useCompleteSession,
  useSessionDetail,
  useSyncConsumptionQueue,
} from '@/hooks/useConsumption';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { navigateBackSafely } from '@/navigation/safeBack';
import { useMikoTheme } from '@/theme';

function formatDisplayTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * Session Overview displaying recorded entries, ethanol grams, estimated alcohol-derived
 * calories, session totals, unsynced badges, and quick Add Beverage / Complete Session actions.
 */
export default function SessionOverviewScreen() {
  const router = useRouter();
  const { theme } = useMikoTheme();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
  const user = useAppSessionStore((state) => state.user);

  const detailQuery = useSessionDetail(user?.id, sessionId);
  const completeMutation = useCompleteSession(user?.id, sessionId ?? '');
  const syncMutation = useSyncConsumptionQueue(user?.id);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  if (detailQuery.isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Session Overview"
          onBack={() => navigateBackSafely(router, '/(protected)/sessions')}
        />
        <LoadingState message="Loading session..." />
      </ScreenContainer>
    );
  }

  if (detailQuery.isError) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Session Overview"
          onBack={() => navigateBackSafely(router, '/(protected)/sessions')}
        />
        <ErrorState
          title="Could not load session"
          message={detailQuery.error.message}
          onRetry={() => void detailQuery.refetch()}
        />
      </ScreenContainer>
    );
  }

  const data = detailQuery.data;
  if (!data) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title="Session Overview"
          onBack={() => navigateBackSafely(router, '/(protected)/sessions')}
        />
        <EmptyState
          title="Session not found"
          description="Start a new session or open one from Session History."
          actionLabel="Go to Session History"
          onAction={() => router.replace('/(protected)/sessions' as never)}
        />
      </ScreenContainer>
    );
  }

  const { session, entries, totals } = data;
  const hasUnsynced = session.syncStatus !== 'synced' || totals.hasUnsyncedEntries;

  const handleSyncRetry = async () => {
    try {
      const res = await syncMutation.mutateAsync();
      setSyncNotice(res.message);
    } catch (error) {
      setSyncNotice(error instanceof Error ? error.message : 'Unable to sync local drafts.');
    }
  };

  const handleCompleteSession = async () => {
    try {
      await completeMutation.mutateAsync();
      setSyncNotice('Session marked complete.');
    } catch (error) {
      setSyncNotice(
        error instanceof Error ? error.message : 'Could not update session status right now.',
      );
    }
  };

  return (
    <ScreenContainer testID="session-overview-screen">
      <ScreenHeader
        title={session.title ?? 'Consumption Session'}
        subtitle={`Started ${formatDisplayTimestamp(session.startedAt)}`}
        onBack={() => router.replace('/(protected)/sessions' as never)}
      />

      <MikoCard tone="elevated" elevation="card">
        <View style={styles.totalsCard}>
          <View style={styles.badgeRow}>
            <StatusBadge
              status={session.status === 'completed' ? 'verified' : 'estimated'}
              label={session.status === 'completed' ? 'Completed' : 'Active session'}
            />
            {hasUnsynced ? (
              <StatusBadge status="missing" label="Unsynced local draft" />
            ) : (
              <StatusBadge status="verified" label="Synced" />
            )}
          </View>

          <MikoHeading level="h1" testID="session-total-ethanol">
            {formatEthanolGrams(totals.totalEthanolGrams)}
          </MikoHeading>
          <MikoCaption>
            Total pure alcohol across {totals.entryCount} drink(s) ({totals.totalVolumeMl} ml)
          </MikoCaption>
          <MikoCaption testID="session-total-calories">
            {formatAlcoholCalories(totals.totalAlcoholCalories)}
          </MikoCaption>

          {hasUnsynced ? (
            <SecondaryButton
              label={syncMutation.isPending ? 'Syncing...' : 'Sync pending drafts'}
              onPress={handleSyncRetry}
              loading={syncMutation.isPending}
              testID="session-retry-sync-button"
            />
          ) : null}

          {syncNotice ? <MikoCaption tone="accent">{syncNotice}</MikoCaption> : null}
        </View>
      </MikoCard>

      <PrimaryButton
        label="Add beverage to session"
        onPress={() => router.push(`/(protected)/sessions/${session.id}/add` as never)}
        fullWidth
        size="lg"
        testID="session-add-beverage-button"
      />

      <MikoSection title="Recorded Beverages" subtitle="Tap any entry to inspect or edit">
        {entries.length === 0 ? (
          <EmptyState
            title="No drinks recorded yet"
            description="Add a beverage from the catalogue or enter a drink manually."
            mascotExpression="curious"
          />
        ) : (
          <View style={styles.listStack}>
            {entries.map((entry) => (
              <Pressable
                key={entry.id}
                onPress={() => router.push(`/(protected)/entries/${entry.id}` as never)}
                accessibilityRole="button"
                accessibilityLabel={`${entry.beverageNameSnapshot}, ${entry.volumeMl} ml`}
                style={({ pressed }) => ({
                  opacity: pressed ? theme.motion.pressedOpacity : 1,
                })}
                testID={`session-entry-card-${entry.id}`}
              >
                <MikoCard>
                  <View style={styles.entryHeader}>
                    <View style={styles.entryTitleBlock}>
                      <MikoLabel>{entry.beverageNameSnapshot}</MikoLabel>
                      <MikoCaption>
                        {entry.volumeMl} ml · {entry.abvPercentageSnapshot}% ABV ·{' '}
                        {formatDisplayTimestamp(entry.consumedAt)}
                      </MikoCaption>
                    </View>
                    {entry.syncStatus !== 'synced' ? (
                      <StatusBadge status="missing" label="Unsynced" />
                    ) : (
                      <StatusBadge status="verified" label="Synced" />
                    )}
                  </View>
                  <View style={styles.entryMetrics}>
                    <MikoText variant="label" tone="accent">
                      {formatEthanolGrams(entry.ethanolGrams)}
                    </MikoText>
                    <MikoCaption>{formatAlcoholCalories(entry.alcoholCalories)}</MikoCaption>
                  </View>
                </MikoCard>
              </Pressable>
            ))}
          </View>
        )}
      </MikoSection>

      {session.status === 'active' ? (
        <SecondaryButton
          label="Mark session complete"
          onPress={() => void handleCompleteSession()}
          loading={completeMutation.isPending}
          fullWidth
          testID="complete-session-button"
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  totalsCard: {
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  listStack: {
    gap: 10,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  entryTitleBlock: {
    flex: 1,
    gap: 2,
  },
  entryMetrics: {
    marginTop: 8,
    gap: 2,
  },
});
