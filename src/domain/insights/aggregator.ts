import {
  computeConsumptionEntryMetrics,
  roundDecimalForPresentation,
  sumExactDecimals,
} from '@/domain/calculations';
import type { ConsumptionEntry, ConsumptionSession } from '@/domain/models/consumption';
import type {
  BeveragePreferenceItem,
  BeveragePreferencesSummary,
  DashboardAndInsightsSnapshot,
  InsightsDateRange,
  InsightsSyncSummary,
  OverviewSummary,
  PeriodComparisonMetric,
  PeriodComparisonSummary,
  RecentSessionItem,
  SessionPatternSummary,
  TimeSeriesBucket,
  WeekdayPatternPoint,
} from '@/domain/models/insights';
import {
  addDaysToDateKey,
  buildPreviousComparisonRange,
  formatDateKeyInTimeZone,
  getWeekdayOrderMonSun,
} from './dateRanges';

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export interface RawConsumableRecordSet {
  sessions: readonly ConsumptionSession[];
  entries: readonly ConsumptionEntry[];
}

/**
 * Deduplicates local SQLite records and cloud Supabase records.
 * - Excludes records marked pending_delete locally.
 * - Prefers local unsynced mutations over stale cloud snapshots.
 * - Deduplicates entries by id and clientIdempotencyKey so synced records never double-count.
 */
export function deduplicateSessionsAndEntries(
  local: RawConsumableRecordSet,
  remote: RawConsumableRecordSet,
  userId: string,
): RawConsumableRecordSet {
  const sessionMap = new Map<string, ConsumptionSession>();

  for (const s of remote.sessions) {
    if (s.userId === userId) {
      sessionMap.set(s.id, s);
    }
  }
  for (const s of local.sessions) {
    if (s.userId !== userId) {
      continue;
    }
    const existing = sessionMap.get(s.id);
    if (!existing || s.syncStatus !== 'synced' || s.clientRevision >= existing.clientRevision) {
      sessionMap.set(s.id, s);
    }
  }

  const deletedSessionIds = new Set(
    Array.from(sessionMap.values())
      .filter((s) => s.syncStatus === 'pending_delete')
      .map((s) => s.id),
  );

  const activeSessions = Array.from(sessionMap.values())
    .filter((s) => s.syncStatus !== 'pending_delete' && s.status !== 'archived')
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  // Deduplicate entries across id and clientIdempotencyKey
  const entryById = new Map<string, ConsumptionEntry>();
  const idempotencyToId = new Map<string, string>();

  const registerEntry = (entry: ConsumptionEntry, preferOverExisting: boolean) => {
    if (entry.userId !== userId || deletedSessionIds.has(entry.sessionId)) {
      return;
    }
    const mappedId = entry.clientIdempotencyKey
      ? idempotencyToId.get(entry.clientIdempotencyKey)
      : undefined;
    const targetKey = mappedId ?? entry.id;
    const existing = entryById.get(targetKey);

    if (!existing || preferOverExisting || entry.clientRevision > existing.clientRevision) {
      entryById.set(targetKey, entry);
      if (entry.clientIdempotencyKey) {
        idempotencyToId.set(entry.clientIdempotencyKey, targetKey);
      }
    }
  };

  for (const e of remote.entries) {
    registerEntry(e, false);
  }
  for (const e of local.entries) {
    registerEntry(e, e.syncStatus !== 'synced');
  }

  const activeEntries = Array.from(entryById.values())
    .filter((e) => e.syncStatus !== 'pending_delete')
    .sort((a, b) => b.consumedAt.localeCompare(a.consumedAt));

  return {
    sessions: activeSessions,
    entries: activeEntries,
  };
}

interface EvaluatedEntry {
  entry: ConsumptionEntry;
  dateKey: string;
  validVolumeMl: number | null;
  ethanolGramsExact: string | null;
  alcoholCaloriesExact: string | null;
  missingOrInvalidAbv: boolean;
}

function evaluateEntry(entry: ConsumptionEntry, timeZone: string): EvaluatedEntry | null {
  const parsedTime = Date.parse(entry.consumedAt);
  if (Number.isNaN(parsedTime)) {
    return null;
  }

  const volumeFinite =
    typeof entry.volumeMl === 'number' && Number.isFinite(entry.volumeMl) && entry.volumeMl >= 0;
  if (!volumeFinite) {
    return null;
  }

  const calc = computeConsumptionEntryMetrics(entry.volumeMl, entry.abvPercentageSnapshot);
  const dateKey = formatDateKeyInTimeZone(entry.consumedAt, timeZone);

  if (!calc.ok) {
    return {
      entry,
      dateKey,
      validVolumeMl: entry.volumeMl,
      ethanolGramsExact: null,
      alcoholCaloriesExact: null,
      missingOrInvalidAbv: true,
    };
  }

  return {
    entry,
    dateKey,
    validVolumeMl: calc.volumeMl,
    ethanolGramsExact: calc.ethanolGramsExact,
    alcoholCaloriesExact: calc.alcoholCaloriesExact,
    missingOrInvalidAbv: false,
  };
}

function isDateKeyInRange(dateKey: string, range: InsightsDateRange): boolean {
  return dateKey >= range.startDate && dateKey <= range.endDate;
}

function summarizePeriodEntries(
  sessions: readonly ConsumptionSession[],
  evaluatedEntries: readonly EvaluatedEntry[],
  range: InsightsDateRange,
): OverviewSummary {
  const inRangeEntries = evaluatedEntries.filter((e) => isDateKeyInRange(e.dateKey, range));
  const sessionIdsFromEntries = new Set(inRangeEntries.map((e) => e.entry.sessionId));

  const inRangeSessions = sessions.filter((s) => {
    const startKey = formatDateKeyInTimeZone(s.startedAt, range.timeZone);
    return isDateKeyInRange(startKey, range) || sessionIdsFromEntries.has(s.id);
  });

  const validEthanolItems = inRangeEntries.filter(
    (e): e is EvaluatedEntry & { ethanolGramsExact: string; alcoholCaloriesExact: string } =>
      e.ethanolGramsExact !== null && e.alcoholCaloriesExact !== null,
  );
  const missingAbvItems = inRangeEntries.filter((e) => e.missingOrInvalidAbv);

  const totalVolumeExact = sumExactDecimals(inRangeEntries.map((e) => e.validVolumeMl ?? 0));
  const totalEthanolExact = sumExactDecimals(validEthanolItems.map((e) => e.ethanolGramsExact));
  const totalCaloriesExact = sumExactDecimals(validEthanolItems.map((e) => e.alcoholCaloriesExact));
  const excludedVolumeExact = sumExactDecimals(missingAbvItems.map((e) => e.validVolumeMl ?? 0));

  const totalSessions = inRangeSessions.length;
  const totalVolumeMl = Number(totalVolumeExact);
  const totalEthanolGrams = Number(totalEthanolExact);
  const totalAlcoholCalories = Number(totalCaloriesExact);
  const excludedVolumeMl = Number(excludedVolumeExact);

  const explanation =
    missingAbvItems.length > 0
      ? `${missingAbvItems.length} recorded beverage(s) (${excludedVolumeMl} ml) lacked a valid ABV and were excluded from ethanol and alcohol-derived calorie totals.`
      : null;

  return {
    dateRange: range,
    totalSessions,
    totalEntries: inRangeEntries.length,
    includedEthanolEntries: validEthanolItems.length,
    totalVolumeMl,
    totalVolumeMlExact: totalVolumeExact,
    totalEthanolGrams,
    totalEthanolGramsExact: totalEthanolExact,
    totalAlcoholCalories,
    totalAlcoholCaloriesExact: totalCaloriesExact,
    averageSessionEthanolGrams:
      totalSessions > 0 && validEthanolItems.length > 0 ? totalEthanolGrams / totalSessions : null,
    averageSessionVolumeMl: totalSessions > 0 ? totalVolumeMl / totalSessions : null,
    excludedMissingAbv: {
      excludedCount: missingAbvItems.length,
      excludedVolumeMl,
      explanation,
    },
  };
}

function buildTimeSeriesBuckets(
  range: InsightsDateRange,
  sessions: readonly ConsumptionSession[],
  inRangeEntries: readonly EvaluatedEntry[],
  todayLocal: string,
): TimeSeriesBucket[] {
  // Daily buckets up to 14 days; 7-day buckets for 30d/90d/longer custom periods.
  const bucketSpanDays = range.totalDays <= 14 ? 1 : 7;
  const buckets: TimeSeriesBucket[] = [];

  let cursor = range.startDate;
  while (cursor <= range.endDate) {
    const rawEnd = addDaysToDateKey(cursor, bucketSpanDays - 1);
    const bucketEnd = rawEnd > range.endDate ? range.endDate : rawEnd;

    const bucketEntries = inRangeEntries.filter(
      (e) => e.dateKey >= cursor && e.dateKey <= bucketEnd,
    );
    const entrySessionIds = new Set(bucketEntries.map((e) => e.entry.sessionId));
    const bucketSessions = sessions.filter((s) => {
      const sk = formatDateKeyInTimeZone(s.startedAt, range.timeZone);
      return (sk >= cursor && sk <= bucketEnd) || entrySessionIds.has(s.id);
    });

    const volumeExact = sumExactDecimals(bucketEntries.map((e) => e.validVolumeMl ?? 0));
    const ethanolExact = sumExactDecimals(
      bucketEntries.filter((e) => e.ethanolGramsExact !== null).map((e) => e.ethanolGramsExact!),
    );

    const shortLabel =
      bucketSpanDays === 1 ? cursor.slice(5) : `${cursor.slice(5)}–${bucketEnd.slice(5)}`;

    buckets.push({
      key: `${cursor}_${bucketEnd}`,
      label: shortLabel,
      startDate: cursor,
      endDate: bucketEnd,
      ethanolGrams: Number(ethanolExact),
      volumeMl: Number(volumeExact),
      sessionCount: bucketSessions.length,
      entryCount: bucketEntries.length,
      isIncomplete: bucketEnd >= todayLocal,
    });

    cursor = addDaysToDateKey(bucketEnd, 1);
  }

  return buckets;
}

function buildSessionPatterns(
  range: InsightsDateRange,
  sessions: readonly ConsumptionSession[],
  inRangeEntries: readonly EvaluatedEntry[],
  overview: OverviewSummary,
): SessionPatternSummary {
  const weekdayBuckets: WeekdayPatternPoint[] = WEEKDAY_LABELS.map((label, idx) => ({
    orderIndex: idx,
    label,
    sessionCount: 0,
    entryCount: 0,
    ethanolGrams: 0,
    volumeMl: 0,
  }));

  const sessionWeekdays = new Map<string, number>();
  for (const s of sessions) {
    const startKey = formatDateKeyInTimeZone(s.startedAt, range.timeZone);
    if (isDateKeyInRange(startKey, range)) {
      const wd = getWeekdayOrderMonSun(startKey);
      sessionWeekdays.set(s.id, wd);
      weekdayBuckets[wd]!.sessionCount += 1;
    }
  }

  const entryVolumesByWd: string[][] = Array.from({ length: 7 }, () => []);
  const entryEthanolByWd: string[][] = Array.from({ length: 7 }, () => []);

  for (const item of inRangeEntries) {
    const wd = getWeekdayOrderMonSun(item.dateKey);
    weekdayBuckets[wd]!.entryCount += 1;
    entryVolumesByWd[wd]!.push(String(item.validVolumeMl ?? 0));
    if (item.ethanolGramsExact !== null) {
      entryEthanolByWd[wd]!.push(item.ethanolGramsExact);
    }
  }

  for (let i = 0; i < 7; i += 1) {
    weekdayBuckets[i]!.volumeMl = Number(sumExactDecimals(entryVolumesByWd[i]!));
    weekdayBuckets[i]!.ethanolGrams = Number(sumExactDecimals(entryEthanolByWd[i]!));
  }

  const weeksObserved = Math.max(1, range.elapsedDays / 7);
  return {
    weekdayDistribution: weekdayBuckets,
    sessionsPerWeek: Number(roundDecimalForPresentation(overview.totalSessions / weeksObserved, 1)),
    averageEthanolPerSession: overview.averageSessionEthanolGrams,
    averageVolumePerSession: overview.averageSessionVolumeMl,
  };
}

function buildPreferenceList(
  items: readonly EvaluatedEntry[],
  keyExtractor: (entry: ConsumptionEntry) => string,
  totalVolumeMl: number,
  limit: number = 6,
): BeveragePreferenceItem[] {
  const grouped = new Map<
    string,
    { label: string; entryCount: number; volumes: number[]; ethanols: string[] }
  >();

  for (const item of items) {
    const label = keyExtractor(item.entry);
    const key = label.toLowerCase();
    const bucket = grouped.get(key) ?? { label, entryCount: 0, volumes: [], ethanols: [] };
    bucket.entryCount += 1;
    bucket.volumes.push(item.validVolumeMl ?? 0);
    if (item.ethanolGramsExact !== null) {
      bucket.ethanols.push(item.ethanolGramsExact);
    }
    grouped.set(key, bucket);
  }

  return Array.from(grouped.entries())
    .map(([key, bucket]) => {
      const vol = Number(sumExactDecimals(bucket.volumes));
      const eth = Number(sumExactDecimals(bucket.ethanols));
      const share = totalVolumeMl > 0 ? (vol / totalVolumeMl) * 100 : 0;
      return {
        key,
        label: bucket.label,
        entryCount: bucket.entryCount,
        volumeMl: vol,
        ethanolGrams: eth,
        sharePercentage: Number(roundDecimalForPresentation(share, 1)),
      };
    })
    .sort((a, b) => b.entryCount - a.entryCount || b.volumeMl - a.volumeMl)
    .slice(0, limit);
}

function buildPreferences(
  inRangeEntries: readonly EvaluatedEntry[],
  totalVolumeMl: number,
): BeveragePreferencesSummary {
  return {
    topBeverages: buildPreferenceList(
      inRangeEntries,
      (e) => e.beverageNameSnapshot,
      totalVolumeMl,
      5,
    ),
    topBrands: buildPreferenceList(
      inRangeEntries,
      (e) => e.brandNameSnapshot?.trim() || 'Custom / Unspecified brand',
      totalVolumeMl,
      5,
    ),
    categoryDistribution: buildPreferenceList(
      inRangeEntries,
      (e) => e.categoryNameSnapshot?.trim() || 'Other',
      totalVolumeMl,
      8,
    ),
    disclaimer:
      'Preferences reflect your recorded entries only and may not represent your complete consumption.',
  };
}

function buildMetricComparison(
  currentValue: number,
  previousValue: number,
): PeriodComparisonMetric {
  const absoluteDelta = currentValue - previousValue;
  if (previousValue === 0) {
    return {
      currentValue,
      previousValue,
      absoluteDelta,
      percentageDelta: null,
      baselineStatus: currentValue === 0 ? 'insufficient_data' : 'zero_baseline',
    };
  }

  const pct = ((currentValue - previousValue) / previousValue) * 100;
  return {
    currentValue,
    previousValue,
    absoluteDelta,
    percentageDelta: Number(pct.toFixed(1)),
    baselineStatus: 'comparable',
  };
}

function buildRecentSessions(
  sessions: readonly ConsumptionSession[],
  evaluatedEntries: readonly EvaluatedEntry[],
  limit: number = 5,
): RecentSessionItem[] {
  return sessions.slice(0, limit).map((session) => {
    const sessionEntries = evaluatedEntries.filter((e) => e.entry.sessionId === session.id);
    const validEthanol = sessionEntries.filter((e) => e.ethanolGramsExact !== null);
    const excludedCount = sessionEntries.filter((e) => e.missingOrInvalidAbv).length;

    const totalVolumeMl = Number(sumExactDecimals(sessionEntries.map((e) => e.validVolumeMl ?? 0)));
    const totalEthanolGrams = Number(
      sumExactDecimals(validEthanol.map((e) => e.ethanolGramsExact!)),
    );
    const totalAlcoholCalories = Number(
      sumExactDecimals(validEthanol.map((e) => e.alcoholCaloriesExact!)),
    );

    const beverageNames = Array.from(
      new Set(sessionEntries.map((e) => e.entry.beverageNameSnapshot)),
    );

    return {
      session,
      entries: sessionEntries.map((e) => e.entry),
      beverageNames,
      totalVolumeMl,
      totalEthanolGrams,
      totalAlcoholCalories,
      hasUnsyncedRecords:
        session.syncStatus !== 'synced' ||
        sessionEntries.some((e) => e.entry.syncStatus !== 'synced'),
      excludedMissingAbvCount: excludedCount,
    };
  });
}

/**
 * Pure dashboard & insights computation over deduplicated, user-scoped sessions and entries.
 */
export function buildDashboardAndInsightsSnapshot(params: {
  sessions: readonly ConsumptionSession[];
  entries: readonly ConsumptionEntry[];
  dateRange: InsightsDateRange;
  syncSummary: InsightsSyncSummary;
  now?: Date;
}): DashboardAndInsightsSnapshot {
  const { sessions, entries, dateRange, syncSummary } = params;
  const now = params.now ?? new Date();
  const todayLocal = formatDateKeyInTimeZone(now, dateRange.timeZone);

  const evaluatedEntries = entries
    .map((entry) => evaluateEntry(entry, dateRange.timeZone))
    .filter((item): item is EvaluatedEntry => item !== null);

  const inRangeEntries = evaluatedEntries.filter((e) => isDateKeyInRange(e.dateKey, dateRange));

  const overview = summarizePeriodEntries(sessions, evaluatedEntries, dateRange);
  const previousRange = buildPreviousComparisonRange(dateRange);
  const previousOverview = summarizePeriodEntries(sessions, evaluatedEntries, previousRange);

  const comparison: PeriodComparisonSummary = {
    currentRange: dateRange,
    previousRange,
    sessions: buildMetricComparison(overview.totalSessions, previousOverview.totalSessions),
    volumeMl: buildMetricComparison(overview.totalVolumeMl, previousOverview.totalVolumeMl),
    ethanolGrams: buildMetricComparison(
      overview.totalEthanolGrams,
      previousOverview.totalEthanolGrams,
    ),
    alcoholCalories: buildMetricComparison(
      overview.totalAlcoholCalories,
      previousOverview.totalAlcoholCalories,
    ),
    note: dateRange.isIncompleteCurrentPeriod
      ? `Current period (${dateRange.elapsedDays} of ${dateRange.totalDays} days elapsed) is still in progress.`
      : null,
  };

  return {
    overview,
    recentSessions: buildRecentSessions(sessions, evaluatedEntries, 5),
    timeSeries: buildTimeSeriesBuckets(dateRange, sessions, inRangeEntries, todayLocal),
    patterns: buildSessionPatterns(dateRange, sessions, inRangeEntries, overview),
    preferences: buildPreferences(inRangeEntries, overview.totalVolumeMl),
    comparison,
    syncSummary,
  };
}
