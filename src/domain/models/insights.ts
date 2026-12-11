import type { ConsumptionEntry, ConsumptionSession } from './consumption';

export type InsightsPeriodPreset = '7d' | '30d' | '90d' | 'custom';

export interface InsightsDateRange {
  preset: InsightsPeriodPreset;
  /** Local YYYY-MM-DD inclusive start date in timeZone. */
  startDate: string;
  /** Local YYYY-MM-DD inclusive end date in timeZone. */
  endDate: string;
  /** UTC ISO boundary for the start of startDate in timeZone. */
  startInstantIso: string;
  /** UTC ISO boundary for the end of endDate in timeZone. */
  endInstantIso: string;
  /** IANA timezone identifier (e.g., Asia/Kolkata). */
  timeZone: string;
  totalDays: number;
  elapsedDays: number;
  isIncompleteCurrentPeriod: boolean;
}

export interface InsightsSyncSummary {
  lastSyncedAt: string | null;
  pendingSessionCount: number;
  pendingEntryCount: number;
  totalPendingCount: number;
  hasLocalUnsyncedRecords: boolean;
  remoteConfigured: boolean;
  dataSourceLabel: string;
}

export interface ExcludedEntrySummary {
  excludedCount: number;
  excludedVolumeMl: number;
  explanation: string | null;
}

export interface OverviewSummary {
  dateRange: InsightsDateRange;
  totalSessions: number;
  totalEntries: number;
  includedEthanolEntries: number;
  totalVolumeMl: number;
  totalVolumeMlExact: string;
  totalEthanolGrams: number;
  totalEthanolGramsExact: string;
  totalAlcoholCalories: number;
  totalAlcoholCaloriesExact: string;
  averageSessionEthanolGrams: number | null;
  averageSessionVolumeMl: number | null;
  excludedMissingAbv: ExcludedEntrySummary;
}

export interface TimeSeriesBucket {
  key: string;
  label: string;
  startDate: string;
  endDate: string;
  ethanolGrams: number;
  volumeMl: number;
  sessionCount: number;
  entryCount: number;
  isIncomplete: boolean;
}

export interface WeekdayPatternPoint {
  /** 0 = Mon .. 6 = Sun */
  orderIndex: number;
  label: string;
  sessionCount: number;
  entryCount: number;
  ethanolGrams: number;
  volumeMl: number;
}

export interface SessionPatternSummary {
  weekdayDistribution: readonly WeekdayPatternPoint[];
  sessionsPerWeek: number;
  averageEthanolPerSession: number | null;
  averageVolumePerSession: number | null;
}

export interface BeveragePreferenceItem {
  key: string;
  label: string;
  entryCount: number;
  volumeMl: number;
  ethanolGrams: number;
  sharePercentage: number;
}

export interface BeveragePreferencesSummary {
  topBeverages: readonly BeveragePreferenceItem[];
  topBrands: readonly BeveragePreferenceItem[];
  categoryDistribution: readonly BeveragePreferenceItem[];
  disclaimer: string;
}

export interface PeriodComparisonMetric {
  currentValue: number;
  previousValue: number;
  absoluteDelta: number;
  percentageDelta: number | null;
  baselineStatus: 'comparable' | 'zero_baseline' | 'insufficient_data';
}

export interface PeriodComparisonSummary {
  currentRange: InsightsDateRange;
  previousRange: InsightsDateRange;
  sessions: PeriodComparisonMetric;
  volumeMl: PeriodComparisonMetric;
  ethanolGrams: PeriodComparisonMetric;
  alcoholCalories: PeriodComparisonMetric;
  note: string | null;
}

export interface RecentSessionItem {
  session: ConsumptionSession;
  entries: readonly ConsumptionEntry[];
  beverageNames: readonly string[];
  totalVolumeMl: number;
  totalEthanolGrams: number;
  totalAlcoholCalories: number;
  hasUnsyncedRecords: boolean;
  excludedMissingAbvCount: number;
}

export interface DashboardAndInsightsSnapshot {
  overview: OverviewSummary;
  recentSessions: readonly RecentSessionItem[];
  timeSeries: readonly TimeSeriesBucket[];
  patterns: SessionPatternSummary;
  preferences: BeveragePreferencesSummary;
  comparison: PeriodComparisonSummary;
  syncSummary: InsightsSyncSummary;
}
