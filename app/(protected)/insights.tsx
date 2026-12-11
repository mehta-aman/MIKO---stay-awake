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
  MikoLabel,
  MikoSection,
  MikoText,
  MikoTextInput,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { MikoBarChart, type MikoBarDatum } from '@/components/insights/MikoBarChart';
import { ProtectedBottomNav } from '@/components/insights/ProtectedBottomNav';
import { SyncStatusCard } from '@/components/insights/SyncStatusCard';
import {
  formatAlcoholCalories,
  formatEthanolGrams,
  roundDecimalForPresentation,
} from '@/domain/calculations';
import {
  addDaysToDateKey,
  DEFAULT_INSIGHTS_TIMEZONE,
  formatDateKeyInTimeZone,
  parseLocalDateKey,
} from '@/domain/insights';
import type { InsightsPeriodPreset, PeriodComparisonMetric } from '@/domain/models/insights';
import { useSyncConsumptionQueue } from '@/hooks/useConsumption';
import { useDashboardAndInsights } from '@/hooks/useInsights';
import { useAppSessionStore } from '@/state/useAppSessionStore';
import { TOUCH_TARGET_MIN_SIZE, useMikoTheme } from '@/theme';

const PRESET_OPTIONS: readonly { key: InsightsPeriodPreset; label: string }[] = [
  { key: '7d', label: '7 days' },
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
  { key: 'custom', label: 'Custom' },
];

type ChartMetricKey = 'ethanol' | 'sessions' | 'volume';

function formatComparisonDelta(
  metric: PeriodComparisonMetric,
  unitSuffix: string,
  decimals: number = 1,
): string {
  if (metric.baselineStatus === 'insufficient_data') {
    return 'No recorded data in either period';
  }
  const sign = metric.absoluteDelta > 0 ? '+' : '';
  const deltaText = `${sign}${roundDecimalForPresentation(Math.abs(metric.absoluteDelta), decimals)}`;
  const signedDelta =
    metric.absoluteDelta < 0
      ? `-${roundDecimalForPresentation(Math.abs(metric.absoluteDelta), decimals)}`
      : deltaText;

  if (metric.baselineStatus === 'zero_baseline' || metric.percentageDelta === null) {
    return `${signedDelta} ${unitSuffix} (no prior baseline)`;
  }

  const pctSign = metric.percentageDelta > 0 ? '+' : '';
  return `${signedDelta} ${unitSuffix} (${pctSign}${metric.percentageDelta}%)`;
}

/**
 * Dedicated Personal Insights screen (Phase 5).
 * Displays time-series trends, day-of-week session patterns, beverage preferences,
 * and period comparisons using neutral, non-judgmental awareness language.
 */
export default function PersonalInsightsScreen() {
  const router = useRouter();
  const { theme } = useMikoTheme();
  const user = useAppSessionStore((state) => state.user);

  const [preset, setPreset] = useState<InsightsPeriodPreset>('7d');
  const [customStartInput, setCustomStartInput] = useState(() =>
    addDaysToDateKey(formatDateKeyInTimeZone(new Date(), DEFAULT_INSIGHTS_TIMEZONE), -6),
  );
  const [customEndInput, setCustomEndInput] = useState(() =>
    formatDateKeyInTimeZone(new Date(), DEFAULT_INSIGHTS_TIMEZONE),
  );
  const [appliedCustom, setAppliedCustom] = useState<{ start: string; end: string }>(() => {
    const today = formatDateKeyInTimeZone(new Date(), DEFAULT_INSIGHTS_TIMEZONE);
    return {
      start: addDaysToDateKey(today, -6),
      end: today,
    };
  });
  const [customError, setCustomError] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<ChartMetricKey>('ethanol');
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  const insightsQuery = useDashboardAndInsights({
    userId: user?.id,
    preset,
    customStartDate: preset === 'custom' ? appliedCustom.start : undefined,
    customEndDate: preset === 'custom' ? appliedCustom.end : undefined,
  });
  const syncMutation = useSyncConsumptionQueue(user?.id);

  const handleApplyCustom = () => {
    const startOk = parseLocalDateKey(customStartInput);
    const endOk = parseLocalDateKey(customEndInput);
    if (!startOk || !endOk) {
      setCustomError('Enter valid dates in YYYY-MM-DD format.');
      return;
    }
    if (customStartInput.trim() > customEndInput.trim()) {
      setCustomError('Start date cannot be after end date.');
      return;
    }
    setCustomError(null);
    setAppliedCustom({ start: customStartInput.trim(), end: customEndInput.trim() });
  };

  const snapshot = insightsQuery.data;

  const timeSeriesBars: MikoBarDatum[] = (snapshot?.timeSeries ?? []).map((bucket) => {
    if (chartMetric === 'sessions') {
      return {
        key: bucket.key,
        label: bucket.label,
        value: bucket.sessionCount,
        formattedValue: `${bucket.sessionCount} sess.`,
        isIncomplete: bucket.isIncomplete,
      };
    }
    if (chartMetric === 'volume') {
      return {
        key: bucket.key,
        label: bucket.label,
        value: bucket.volumeMl,
        formattedValue: `${roundDecimalForPresentation(bucket.volumeMl, 0)} ml`,
        isIncomplete: bucket.isIncomplete,
      };
    }
    return {
      key: bucket.key,
      label: bucket.label,
      value: bucket.ethanolGrams,
      formattedValue: formatEthanolGrams(bucket.ethanolGrams),
      isIncomplete: bucket.isIncomplete,
    };
  });

  const weekdayBars: MikoBarDatum[] = (snapshot?.patterns.weekdayDistribution ?? []).map((day) => ({
    key: day.label,
    label: day.label,
    value: day.sessionCount,
    formattedValue: `${day.sessionCount} (${formatEthanolGrams(day.ethanolGrams)})`,
  }));

  const categoryBars: MikoBarDatum[] = (snapshot?.preferences.categoryDistribution ?? []).map(
    (cat) => ({
      key: cat.key,
      label: cat.label,
      value: cat.volumeMl,
      formattedValue: `${roundDecimalForPresentation(cat.volumeMl, 0)} ml (${cat.sharePercentage}%)`,
    }),
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <ScreenContainer testID="personal-insights-screen" edges={['top']}>
        <ScreenHeader
          title="Personal Insights"
          subtitle="Your recorded patterns and changes over time"
        />

        <View style={styles.pillRow}>
          {PRESET_OPTIONS.map((opt) => {
            const active = preset === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => setPreset(opt.key)}
                accessibilityRole="button"
                accessibilityLabel={`Show ${opt.label} insights`}
                accessibilityState={{ selected: active }}
                testID={`insights-preset-${opt.key}`}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? theme.colors.accentPrimary : theme.colors.surface,
                    borderColor: active ? theme.colors.accentPrimary : theme.colors.borderSubtle,
                    borderRadius: theme.radii.pill,
                  },
                ]}
              >
                <MikoCaption
                  style={{
                    color: active ? theme.colors.accentOnPrimary : theme.colors.textPrimary,
                    fontFamily: theme.typography.fonts.bodySemiBold,
                  }}
                >
                  {opt.label}
                </MikoCaption>
              </Pressable>
            );
          })}
        </View>

        {preset === 'custom' ? (
          <MikoCard testID="custom-range-card">
            <View style={styles.stack}>
              <MikoTextInput
                label="Start date (YYYY-MM-DD)"
                value={customStartInput}
                onChangeText={setCustomStartInput}
                testID="custom-start-date-input"
              />
              <MikoTextInput
                label="End date (YYYY-MM-DD)"
                value={customEndInput}
                onChangeText={setCustomEndInput}
                testID="custom-end-date-input"
              />
              {customError ? <MikoCaption tone="danger">{customError}</MikoCaption> : null}
              <PrimaryButton
                label="Apply custom range"
                onPress={handleApplyCustom}
                testID="apply-custom-range-button"
              />
            </View>
          </MikoCard>
        ) : null}

        {insightsQuery.isLoading ? (
          <LoadingState message="Analyzing recorded entries..." />
        ) : insightsQuery.isError ? (
          <ErrorState
            title="Could not load insights"
            message={insightsQuery.error.message}
            onRetry={() => void insightsQuery.refetch()}
          />
        ) : snapshot ? (
          <>
            <MikoCard tone="elevated" elevation="card">
              <View style={styles.stack}>
                <View style={styles.rowBetween}>
                  <MikoLabel>
                    {snapshot.overview.dateRange.startDate} to {snapshot.overview.dateRange.endDate}
                  </MikoLabel>
                  {snapshot.overview.dateRange.isIncompleteCurrentPeriod ? (
                    <StatusBadge status="estimated" label="Period in progress" />
                  ) : (
                    <StatusBadge status="verified" label="Completed window" />
                  )}
                </View>

                <MikoHeading level="h1" testID="insights-total-ethanol">
                  {formatEthanolGrams(snapshot.overview.totalEthanolGrams)}
                </MikoHeading>
                <MikoCaption>
                  {snapshot.overview.totalSessions} session(s) ·{' '}
                  {roundDecimalForPresentation(snapshot.overview.totalVolumeMl, 0)} ml beverage
                  volume · {formatAlcoholCalories(snapshot.overview.totalAlcoholCalories)}
                </MikoCaption>

                {snapshot.overview.excludedMissingAbv.explanation ? (
                  <MikoCaption tone="danger">
                    {snapshot.overview.excludedMissingAbv.explanation}
                  </MikoCaption>
                ) : null}
              </View>
            </MikoCard>

            <SyncStatusCard
              syncSummary={snapshot.syncSummary}
              syncing={syncMutation.isPending}
              syncFeedback={syncFeedback}
              onRetrySync={async () => {
                const res = await syncMutation.mutateAsync();
                setSyncFeedback(res.message);
              }}
            />

            {snapshot.overview.totalEntries === 0 && snapshot.overview.totalSessions === 0 ? (
              <EmptyState
                title="No records in this period"
                description="Choose another date range or record a session to see your patterns."
                actionLabel="Start a session"
                onAction={() => router.push('/(protected)/sessions/start' as never)}
              />
            ) : (
              <>
                <MikoSection
                  title="Consumption Over Time"
                  subtitle={`Grouped by ${snapshot.overview.dateRange.totalDays <= 14 ? 'day' : 'week'} (${snapshot.overview.dateRange.timeZone})`}
                >
                  <View style={styles.pillRow}>
                    {(
                      [
                        { key: 'ethanol', label: 'Ethanol (g)' },
                        { key: 'sessions', label: 'Sessions' },
                        { key: 'volume', label: 'Volume (ml)' },
                      ] as const
                    ).map((m) => {
                      const active = chartMetric === m.key;
                      return (
                        <Pressable
                          key={m.key}
                          onPress={() => setChartMetric(m.key)}
                          accessibilityRole="button"
                          accessibilityLabel={`Display ${m.label} chart`}
                          accessibilityState={{ selected: active }}
                          style={[
                            styles.pill,
                            {
                              backgroundColor: active
                                ? theme.colors.accentMuted
                                : theme.colors.surface,
                              borderColor: active
                                ? theme.colors.accentPrimary
                                : theme.colors.borderSubtle,
                              borderRadius: theme.radii.pill,
                            },
                          ]}
                        >
                          <MikoCaption tone="primary">{m.label}</MikoCaption>
                        </Pressable>
                      );
                    })}
                  </View>

                  <MikoBarChart
                    title="Recorded Timeline"
                    subtitle={
                      snapshot.overview.dateRange.isIncompleteCurrentPeriod
                        ? 'Sandstone bars indicate an in-progress day or week.'
                        : undefined
                    }
                    bars={timeSeriesBars}
                    testID="insights-timeline-chart"
                  />
                </MikoSection>

                <MikoSection title="Session Patterns" subtitle="Recorded timing & frequency">
                  <MikoCard>
                    <View style={styles.stack}>
                      <MikoCaption>
                        Recorded frequency: {snapshot.patterns.sessionsPerWeek} session(s) per week
                      </MikoCaption>
                      <MikoCaption>
                        Average recorded ethanol per session:{' '}
                        {snapshot.patterns.averageEthanolPerSession !== null
                          ? formatEthanolGrams(snapshot.patterns.averageEthanolPerSession)
                          : '—'}
                      </MikoCaption>
                      <MikoCaption>
                        Average recorded beverage volume per session:{' '}
                        {snapshot.patterns.averageVolumePerSession !== null
                          ? `${roundDecimalForPresentation(snapshot.patterns.averageVolumePerSession, 0)} ml`
                          : '—'}
                      </MikoCaption>
                    </View>
                  </MikoCard>

                  <MikoBarChart
                    title="Recorded Sessions by Day of Week"
                    bars={weekdayBars}
                    testID="insights-weekday-chart"
                  />
                </MikoSection>

                <MikoSection
                  title="Beverage Preferences"
                  subtitle={snapshot.preferences.disclaimer}
                >
                  <MikoBarChart
                    title="Recorded Volume by Category"
                    bars={categoryBars}
                    testID="insights-category-chart"
                  />

                  <MikoCard>
                    <View style={styles.stack}>
                      <MikoLabel>Most frequently recorded beverages</MikoLabel>
                      {snapshot.preferences.topBeverages.length === 0 ? (
                        <MikoCaption>No beverages recorded in this range.</MikoCaption>
                      ) : (
                        snapshot.preferences.topBeverages.map((b) => (
                          <View key={b.key} style={styles.rowBetween}>
                            <MikoCaption tone="primary">{b.label}</MikoCaption>
                            <MikoCaption>
                              {b.entryCount} entry/entries ·{' '}
                              {roundDecimalForPresentation(b.volumeMl, 0)} ml
                            </MikoCaption>
                          </View>
                        ))
                      )}

                      <MikoLabel style={styles.subLabel}>Most frequently recorded brands</MikoLabel>
                      {snapshot.preferences.topBrands.length === 0 ? (
                        <MikoCaption>No brands recorded in this range.</MikoCaption>
                      ) : (
                        snapshot.preferences.topBrands.map((brand) => (
                          <View key={brand.key} style={styles.rowBetween}>
                            <MikoCaption tone="primary">{brand.label}</MikoCaption>
                            <MikoCaption>{brand.entryCount} entry/entries</MikoCaption>
                          </View>
                        ))
                      )}
                    </View>
                  </MikoCard>
                </MikoSection>

                <MikoSection
                  title="Historical Comparison"
                  subtitle={`Compared with ${snapshot.comparison.previousRange.startDate} to ${snapshot.comparison.previousRange.endDate}`}
                >
                  <MikoCard testID="insights-comparison-card">
                    <View style={styles.stack}>
                      {snapshot.comparison.note ? (
                        <MikoCaption tone="accent">{snapshot.comparison.note}</MikoCaption>
                      ) : null}

                      <ComparisonRow
                        label="Pure ethanol"
                        currentText={formatEthanolGrams(
                          snapshot.comparison.ethanolGrams.currentValue,
                        )}
                        previousText={formatEthanolGrams(
                          snapshot.comparison.ethanolGrams.previousValue,
                        )}
                        deltaText={formatComparisonDelta(snapshot.comparison.ethanolGrams, 'g', 1)}
                      />
                      <ComparisonRow
                        label="Recorded sessions"
                        currentText={String(snapshot.comparison.sessions.currentValue)}
                        previousText={String(snapshot.comparison.sessions.previousValue)}
                        deltaText={formatComparisonDelta(
                          snapshot.comparison.sessions,
                          'sessions',
                          0,
                        )}
                      />
                      <ComparisonRow
                        label="Beverage volume"
                        currentText={`${roundDecimalForPresentation(snapshot.comparison.volumeMl.currentValue, 0)} ml`}
                        previousText={`${roundDecimalForPresentation(snapshot.comparison.volumeMl.previousValue, 0)} ml`}
                        deltaText={formatComparisonDelta(snapshot.comparison.volumeMl, 'ml', 0)}
                      />
                    </View>
                  </MikoCard>
                </MikoSection>
              </>
            )}
          </>
        ) : null}
      </ScreenContainer>

      <ProtectedBottomNav activeKey="insights" />
    </View>
  );
}

function ComparisonRow({
  label,
  currentText,
  previousText,
  deltaText,
}: {
  label: string;
  currentText: string;
  previousText: string;
  deltaText: string;
}) {
  return (
    <View style={styles.comparisonBlock}>
      <View style={styles.rowBetween}>
        <MikoLabel>{label}</MikoLabel>
        <MikoText variant="label" tone="accent">
          {currentText}
        </MikoText>
      </View>
      <MikoCaption>
        Prior period: {previousText} · Change: {deltaText}
      </MikoCaption>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    minHeight: TOUCH_TARGET_MIN_SIZE,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    justifyContent: 'center',
  },
  stack: {
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  subLabel: {
    marginTop: 6,
  },
  comparisonBlock: {
    gap: 2,
    paddingVertical: 4,
  },
});
