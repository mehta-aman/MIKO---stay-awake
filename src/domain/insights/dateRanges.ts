import type { InsightsDateRange, InsightsPeriodPreset } from '@/domain/models/insights';

export const DEFAULT_INSIGHTS_TIMEZONE = 'Asia/Kolkata';

const ISO_DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function getDatePartsInTimeZone(
  date: Date,
  timeZone: string,
): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts = formatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes): number => {
    const val = parts.find((p) => p.type === type)?.value;
    return val ? Number.parseInt(val, 10) : 0;
  };

  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour') === 24 ? 0 : read('hour'),
    minute: read('minute'),
    second: read('second'),
  };
}

/**
 * Formats an instant into YYYY-MM-DD within the caller's IANA timezone.
 */
export function formatDateKeyInTimeZone(
  instant: Date | string,
  timeZone: string = DEFAULT_INSIGHTS_TIMEZONE,
): string {
  const date = typeof instant === 'string' ? new Date(instant) : instant;
  if (Number.isNaN(date.getTime())) {
    return '1970-01-01';
  }
  const p = getDatePartsInTimeZone(date, timeZone);
  return `${String(p.year).padStart(4, '0')}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/**
 * Parses a strict YYYY-MM-DD local calendar date. Returns null for invalid dates (e.g. Feb 30).
 */
export function parseLocalDateKey(
  dateKey: string,
): { year: number; month: number; day: number } | null {
  const match = ISO_DAY_PATTERN.exec(dateKey.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const parsed = parseLocalDateKey(dateKey);
  if (!parsed) {
    return dateKey;
  }
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export function diffDaysInclusive(startDate: string, endDate: string): number {
  const a = parseLocalDateKey(startDate);
  const b = parseLocalDateKey(endDate);
  if (!a || !b) {
    return 0;
  }
  const msA = Date.UTC(a.year, a.month - 1, a.day);
  const msB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.floor((msB - msA) / 86_400_000) + 1;
}

/**
 * Returns 0 = Monday .. 6 = Sunday for a YYYY-MM-DD calendar date.
 */
export function getWeekdayOrderMonSun(dateKey: string): number {
  const parsed = parseLocalDateKey(dateKey);
  if (!parsed) {
    return 0;
  }
  const utcDay = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
  return (utcDay + 6) % 7;
}

function localWallClockToUtcDate(
  dateKey: string,
  hour: number,
  minute: number,
  second: number,
  ms: number,
  timeZone: string,
): Date {
  const parsed = parseLocalDateKey(dateKey);
  if (!parsed) {
    return new Date(0);
  }
  const utcGuess = Date.UTC(parsed.year, parsed.month - 1, parsed.day, hour, minute, second, ms);
  const tzParts = getDatePartsInTimeZone(new Date(utcGuess), timeZone);
  const tzAsUtc = Date.UTC(
    tzParts.year,
    tzParts.month - 1,
    tzParts.day,
    tzParts.hour,
    tzParts.minute,
    tzParts.second,
    ms,
  );
  const offsetMs = tzAsUtc - utcGuess;
  const corrected = utcGuess - offsetMs;

  // Second pass handles DST transition boundaries accurately.
  const verifyParts = getDatePartsInTimeZone(new Date(corrected), timeZone);
  const verifyAsUtc = Date.UTC(
    verifyParts.year,
    verifyParts.month - 1,
    verifyParts.day,
    verifyParts.hour,
    verifyParts.minute,
    verifyParts.second,
    ms,
  );
  return new Date(corrected - (verifyAsUtc - utcGuess));
}

export interface BuildDateRangeParams {
  preset: InsightsPeriodPreset;
  customStartDate?: string;
  customEndDate?: string;
  timeZone?: string;
  now?: Date;
}

/**
 * Resolves exact local-calendar boundaries and UTC ISO query instants for 7d, 30d, 90d, or custom.
 */
export function buildInsightsDateRange(params: BuildDateRangeParams): InsightsDateRange {
  const timeZone = params.timeZone ?? DEFAULT_INSIGHTS_TIMEZONE;
  const now = params.now ?? new Date();
  const todayLocal = formatDateKeyInTimeZone(now, timeZone);

  let startDate: string;
  let endDate: string;

  if (params.preset === 'custom') {
    const validStart = params.customStartDate && parseLocalDateKey(params.customStartDate);
    const validEnd = params.customEndDate && parseLocalDateKey(params.customEndDate);
    if (!validStart || !validEnd) {
      throw new Error('Enter valid start and end dates in YYYY-MM-DD format.');
    }
    if (params.customStartDate! > params.customEndDate!) {
      throw new Error('Start date cannot be after end date.');
    }
    const span = diffDaysInclusive(params.customStartDate!, params.customEndDate!);
    if (span > 366) {
      throw new Error('Custom date ranges cannot exceed 366 days.');
    }
    startDate = params.customStartDate!;
    endDate = params.customEndDate!;
  } else {
    const dayCounts: Record<Exclude<InsightsPeriodPreset, 'custom'>, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
    };
    const count = dayCounts[params.preset];
    endDate = todayLocal;
    startDate = addDaysToDateKey(todayLocal, -(count - 1));
  }

  const totalDays = Math.max(1, diffDaysInclusive(startDate, endDate));
  const startUtc = localWallClockToUtcDate(startDate, 0, 0, 0, 0, timeZone);
  const endUtc = localWallClockToUtcDate(endDate, 23, 59, 59, 999, timeZone);

  const isIncompleteCurrentPeriod = endDate >= todayLocal;
  const elapsedDays = isIncompleteCurrentPeriod
    ? Math.max(1, Math.min(totalDays, diffDaysInclusive(startDate, todayLocal)))
    : totalDays;

  return {
    preset: params.preset,
    startDate,
    endDate,
    startInstantIso: startUtc.toISOString(),
    endInstantIso: endUtc.toISOString(),
    timeZone,
    totalDays,
    elapsedDays,
    isIncompleteCurrentPeriod,
  };
}

/**
 * Builds the immediately preceding equal-length comparison window [start - N, start - 1].
 */
export function buildPreviousComparisonRange(current: InsightsDateRange): InsightsDateRange {
  const prevEnd = addDaysToDateKey(current.startDate, -1);
  const prevStart = addDaysToDateKey(prevEnd, -(current.totalDays - 1));
  const startUtc = localWallClockToUtcDate(prevStart, 0, 0, 0, 0, current.timeZone);
  const endUtc = localWallClockToUtcDate(prevEnd, 23, 59, 59, 999, current.timeZone);

  return {
    preset: current.preset,
    startDate: prevStart,
    endDate: prevEnd,
    startInstantIso: startUtc.toISOString(),
    endInstantIso: endUtc.toISOString(),
    timeZone: current.timeZone,
    totalDays: current.totalDays,
    elapsedDays: current.totalDays,
    isIncompleteCurrentPeriod: false,
  };
}
