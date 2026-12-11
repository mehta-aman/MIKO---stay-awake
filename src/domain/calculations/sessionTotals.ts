import { calculateAlcoholMetrics, type AlcoholCalculationResult } from './alcoholCalculator';
import type { ConsumptionEntry, SessionTotals } from '@/domain/models/consumption';

interface ScaledValue {
  digits: bigint;
  scale: number;
}

function parseExactDecimal(input: string | number): ScaledValue {
  const text = typeof input === 'number' ? input.toString() : input.trim();
  if (!text || text.includes('e') || text.includes('E')) {
    const num = Number(text);
    const fixed = Number.isFinite(num) && num >= 0 ? num.toFixed(8).replace(/\.?0+$/, '') : '0';
    return parseExactDecimal(fixed || '0');
  }

  const [whole = '0', frac = ''] = text.split('.');
  const safeWhole = /^\d+$/.test(whole) ? whole : '0';
  const safeFrac = /^\d+$/.test(frac) ? frac : '';
  return {
    digits: BigInt(`${safeWhole}${safeFrac}`),
    scale: safeFrac.length,
  };
}

export function sumExactDecimals(values: readonly (string | number)[]): string {
  if (values.length === 0) {
    return '0';
  }
  const parsed = values.map(parseExactDecimal);
  const maxScale = parsed.reduce((acc, item) => Math.max(acc, item.scale), 0);

  let totalDigits = 0n;
  for (const item of parsed) {
    const multiplier = 10n ** BigInt(maxScale - item.scale);
    totalDigits += item.digits * multiplier;
  }

  if (totalDigits === 0n) {
    return '0';
  }
  if (maxScale === 0) {
    return totalDigits.toString();
  }

  const raw = totalDigits.toString().padStart(maxScale + 1, '0');
  const split = raw.length - maxScale;
  const whole = raw.slice(0, split);
  const frac = raw.slice(split).replace(/0+$/, '');
  return frac.length > 0 ? `${whole}.${frac}` : whole;
}

/**
 * Reuses the single Phase 3 alcohol calculation engine for consumption entry metrics.
 */
export function computeConsumptionEntryMetrics(
  volumeMl: number | string | null | undefined,
  abvPercentage: number | string | null | undefined,
): AlcoholCalculationResult {
  return calculateAlcoholMetrics({ volumeMl, abvPercentage });
}

/**
 * Dynamically sums active (non-pending-delete) entries in a session using exact decimal arithmetic.
 * Never mutates or duplicates stored totals on the session object.
 */
export function calculateSessionTotals(entries: readonly ConsumptionEntry[]): SessionTotals {
  const activeEntries = entries.filter((entry) => entry.syncStatus !== 'pending_delete');

  const totalVolumeExact = sumExactDecimals(activeEntries.map((entry) => entry.volumeMl));
  const totalEthanolExact = sumExactDecimals(activeEntries.map((entry) => entry.ethanolGramsExact));
  const totalCaloriesExact = sumExactDecimals(
    activeEntries.map((entry) => entry.alcoholCaloriesExact),
  );

  const hasUnsyncedEntries = entries.some((entry) => entry.syncStatus !== 'synced');

  return {
    entryCount: activeEntries.length,
    totalVolumeMl: Number(totalVolumeExact),
    totalVolumeMlExact: totalVolumeExact,
    totalEthanolGrams: Number(totalEthanolExact),
    totalEthanolGramsExact: totalEthanolExact,
    totalAlcoholCalories: Number(totalCaloriesExact),
    totalAlcoholCaloriesExact: totalCaloriesExact,
    hasUnsyncedEntries,
  };
}
