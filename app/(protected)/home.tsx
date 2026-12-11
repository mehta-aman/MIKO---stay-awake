import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  MikoCaption,
  MikoCard,
  MikoHeading,
  MikoLabel,
  MikoMascot,
  MikoSection,
  MikoText,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  StatusBadge,
} from '@/components';
import { ProtectedBottomNav } from '@/components/insights/ProtectedBottomNav';
import { SyncStatusCard } from '@/components/insights/SyncStatusCard';
import {
  formatAlcoholCalories,
  formatEthanolGrams,
  roundDecimalForPresentation,
} from '@/domain/calculations';
import { useSyncConsumptionQueue } from '@/hooks/useConsumption';
import { useDashboardAndInsights } from '@/hooks/useInsights';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { useMikoTheme } from '@/theme';

function getNeutralGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Personalized MIKO Home Dashboard (Phase 5).
 * Presents calm, non-judgmental summaries of recorded activity without safe-limit claims.
 */
export default function HomeDashboardScreen() {
  const router = useRouter();
  const { theme } = useMikoTheme();
  const user = useAppSessionStore((state) => state.user);
  const onboarding = useAppSessionStore((state) => state.onboarding);
  const signOut = useAppSessionStore((state) => state.signOut);

  const dashboardQuery = useDashboardAndInsights({
    userId: user?.id,
    preset: '7d',
  });
  const syncMutation = useSyncConsumptionQueue(user?.id);

  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [confirmSignOutVisible, setConfirmSignOutVisible] = useState(false);

  const handleRetrySync = async () => {
    try {
      const res = await syncMutation.mutateAsync();
      setSyncFeedback(res.message);
    } catch (error) {
      setSyncFeedback(error instanceof Error ? error.message : 'Unable to sync local records.');
    }
  };

  const handleConfirmSignOut = async () => {
    setConfirmSignOutVisible(false);
    await signOut();
    router.replace('/(auth)/sign-in' as never);
  };

  const snapshot = dashboardQuery.data;

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScreenContainer testID="protected-home-screen" edges={['top']}>
        <ScreenHeader title="MIKO Home" subtitle="Stay aware. Stay ahead." />

        <MikoCard tone="elevated" elevation="card">
          <View style={styles.welcomeRow}>
            <MikoMascot expression="observant" size="sm" />
            <View style={styles.welcomeText}>
              <MikoHeading level="h2">{getNeutralGreeting()}</MikoHeading>
              <MikoText variant="bodySmall" tone="secondary">
                Review your recorded activity and keep track of your personal consumption at your
                own pace.
              </MikoText>
            </View>
          </View>
          <View style={styles.welcomeAction}>
            <PrimaryButton
              label="Start a new session"
              onPress={() => router.push('/(protected)/sessions/start' as never)}
              fullWidth
              testID="home-start-session-button"
            />
          </View>
        </MikoCard>

        {dashboardQuery.isLoading ? (
          <LoadingState message="Preparing your personal overview..." />
        ) : dashboardQuery.isError ? (
          <ErrorState
            title="Could not load dashboard"
            message={dashboardQuery.error.message}
            onRetry={() => void dashboardQuery.refetch()}
          />
        ) : snapshot ? (
          <>
            <MikoSection
              title="Personal Overview"
              subtitle={`Last 7 days (${snapshot.overview.dateRange.startDate} to ${snapshot.overview.dateRange.endDate} · ${snapshot.overview.dateRange.timeZone})`}
            >
              <MikoCard testID="home-overview-card">
                <View style={styles.statsGrid}>
                  <StatTile
                    label="Recorded sessions"
                    value={String(snapshot.overview.totalSessions)}
                  />
                  <StatTile
                    label="Beverage volume"
                    value={`${roundDecimalForPresentation(snapshot.overview.totalVolumeMl, 0)} ml`}
                  />
                  <StatTile
                    label="Pure ethanol"
                    value={formatEthanolGrams(snapshot.overview.totalEthanolGrams)}
                  />
                  <StatTile
                    label="Avg per session"
                    value={
                      snapshot.overview.averageSessionEthanolGrams !== null
                        ? formatEthanolGrams(snapshot.overview.averageSessionEthanolGrams)
                        : '—'
                    }
                  />
                </View>

                <View style={styles.calorieRow}>
                  <MikoCaption>
                    Estimated alcohol-derived energy:{' '}
                    {formatAlcoholCalories(snapshot.overview.totalAlcoholCalories)}
                  </MikoCaption>
                  <MikoCaption>
                    Units: {onboarding.preferences.volumeUnit} ·{' '}
                    {onboarding.preferences.pureAlcoholUnit} (ABV %)
                  </MikoCaption>
                </View>

                {snapshot.overview.excludedMissingAbv.explanation ? (
                  <View style={styles.excludedNotice}>
                    <StatusBadge status="missing" label="Incomplete ABV excluded" />
                    <MikoCaption>{snapshot.overview.excludedMissingAbv.explanation}</MikoCaption>
                  </View>
                ) : null}
              </MikoCard>

              <SyncStatusCard
                syncSummary={snapshot.syncSummary}
                syncing={syncMutation.isPending}
                syncFeedback={syncFeedback}
                onRetrySync={handleRetrySync}
              />
            </MikoSection>

            <MikoSection
              title="Recent Activity"
              subtitle="Your latest recorded sessions"
              rightSlot={
                <SecondaryButton
                  label="All history"
                  onPress={() => router.push('/(protected)/sessions' as never)}
                />
              }
            >
              {snapshot.recentSessions.length === 0 ? (
                <EmptyState
                  title="No recorded sessions yet"
                  description="Start a session whenever you choose to record a drink."
                  mascotExpression="friendly"
                  actionLabel="Start a session"
                  onAction={() => router.push('/(protected)/sessions/start' as never)}
                />
              ) : (
                <View style={styles.listStack}>
                  {snapshot.recentSessions.map((item) => (
                    <Pressable
                      key={item.session.id}
                      onPress={() =>
                        router.push(`/(protected)/sessions/${item.session.id}` as never)
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`${item.session.title ?? 'Session'}, ${formatEthanolGrams(item.totalEthanolGrams)}`}
                    >
                      <MikoCard>
                        <View style={styles.recentTop}>
                          <View style={styles.recentInfo}>
                            <MikoLabel>{item.session.title ?? 'Consumption Session'}</MikoLabel>
                            <MikoCaption>
                              {new Date(item.session.startedAt).toLocaleString('en-IN', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </MikoCaption>
                          </View>
                          <StatusBadge
                            status={item.hasUnsyncedRecords ? 'missing' : 'verified'}
                            label={item.hasUnsyncedRecords ? 'Unsynced' : 'Synced'}
                          />
                        </View>
                        <View style={styles.recentMeta}>
                          <MikoCaption tone="primary">
                            {item.beverageNames.length > 0
                              ? item.beverageNames.join(', ')
                              : 'No beverages added yet'}
                          </MikoCaption>
                          <MikoText variant="label" tone="accent">
                            {formatEthanolGrams(item.totalEthanolGrams)} · {item.totalVolumeMl} ml
                          </MikoText>
                        </View>
                      </MikoCard>
                    </Pressable>
                  ))}
                </View>
              )}
            </MikoSection>
          </>
        ) : null}

        <MikoSection title="Quick Actions">
          <View style={styles.quickActions}>
            <SecondaryButton
              label="View Personal Insights"
              onPress={() => router.push('/(protected)/insights' as never)}
              fullWidth
              testID="home-insights-button"
            />
            <SecondaryButton
              label="Explore Beverage Catalogue"
              onPress={() => router.push('/(protected)/explore' as never)}
              fullWidth
              testID="protected-explore-button"
            />
            <SecondaryButton
              label="View Session History"
              onPress={() => router.push('/(protected)/sessions' as never)}
              fullWidth
              testID="protected-session-history-button"
            />
            <SecondaryButton
              label="Sign out"
              onPress={() => setConfirmSignOutVisible(true)}
              fullWidth
              testID="protected-sign-out-button"
            />
          </View>
        </MikoSection>

        <ConfirmationDialog
          visible={confirmSignOutVisible}
          title="Sign out of MIKO?"
          message="Your encrypted session will be removed from this device."
          confirmLabel="Sign out"
          onConfirm={handleConfirmSignOut}
          onCancel={() => setConfirmSignOutVisible(false)}
        />
      </ScreenContainer>

      <ProtectedBottomNav activeKey="home" />
    </View>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  const { theme } = useMikoTheme();
  return (
    <View
      style={[
        styles.statTile,
        {
          backgroundColor: theme.colors.surfaceSubtle,
          borderRadius: theme.radii.md,
        },
      ]}
    >
      <MikoCaption>{label}</MikoCaption>
      <MikoHeading level="h3">{value}</MikoHeading>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  welcomeText: {
    flex: 1,
    gap: 4,
  },
  welcomeAction: {
    marginTop: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    width: '48%',
    padding: 12,
    gap: 4,
  },
  calorieRow: {
    marginTop: 12,
    gap: 2,
  },
  excludedNotice: {
    marginTop: 10,
    gap: 6,
  },
  listStack: {
    gap: 10,
  },
  recentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  recentInfo: {
    flex: 1,
    gap: 2,
  },
  recentMeta: {
    marginTop: 8,
    gap: 2,
  },
  quickActions: {
    gap: 10,
  },
});
