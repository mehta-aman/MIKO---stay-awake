/**
 * Pure, versioned, decimal-safe alcohol calculation engine.
 *
 * Formulas:
 *   ethanol_grams = volume_ml * (abv_percentage / 100) * 0.789
 *   alcohol_calories = ethanol_grams * 7
 *
 * Intermediate values are computed with exact BigInt base-10 scaled arithmetic
 * without floating-point drift or premature rounding. Rounding happens only at presentation time.
 * Never computes or communicates safe drinking allowances or medical outcomes.
 */

export const ALCOHOL_CALCULATION_VERSION = '1.0.0';
export const ETHANOL_DENSITY_G_PER_ML = '0.789';
export const ETHANOL_KCAL_PER_GRAM = '7';

export type CalculationErrorCode =
  'missing_abv' | 'invalid_abv' | 'missing_volume' | 'invalid_volume';

export interface AlcoholCalculationInput {
  volumeMl: number | string | null | undefined;
  abvPercentage: number | string | null | undefined;
}

export interface AlcoholCalculationSuccess {
  ok: true;
  calculationVersion: string;
  volumeMl: number;
  abvPercentage: number;
  ethanolGrams: number;
  ethanolGramsExact: string;
  alcoholCalories: number;
  alcoholCaloriesExact: string;
  calorieBasis: 'estimated_alcohol_derived';
}

export interface AlcoholCalculationFailure {
  ok: false;
  code: CalculationErrorCode;
  message: string;
}

export type AlcoholCalculationResult = AlcoholCalculationSuccess | AlcoholCalculationFailure;

interface ScaledDecimal {
  digits: bigint;
  scale: number;
}

const DECIMAL_STRING_PATTERN = /^(-)?(\d+)(?:\.(\d+))?$/;

function parseNonNegativeDecimal(raw: number | string): ScaledDecimal | null {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) {
      return null;
    }
    return parseDecimalString(raw.toString());
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.startsWith('-')) {
    return null;
  }
  return parseDecimalString(trimmed);
}

function parseDecimalString(text: string): ScaledDecimal | null {
  if (text.includes('e') || text.includes('E')) {
    const asNumber = Number(text);
    if (!Number.isFinite(asNumber) || asNumber < 0) {
      return null;
    }
    // Expand scientific notation cleanly up to 12 decimal places.
    const fixed = asNumber.toFixed(12).replace(/\.?0+$/, '');
    return parseDecimalString(fixed.length === 0 ? '0' : fixed);
  }

  const match = DECIMAL_STRING_PATTERN.exec(text);
  if (!match || match[1] === '-') {
    return null;
  }

  const whole = match[2] ?? '0';
  const frac = match[3] ?? '';
  const digits = BigInt(`${whole}${frac}`);
  return {
    digits,
    scale: frac.length,
  };
}

function formatScaledDecimal(value: ScaledDecimal): string {
  if (value.digits === 0n) {
    return '0';
  }
  if (value.scale === 0) {
    return value.digits.toString();
  }

  const raw = value.digits.toString().padStart(value.scale + 1, '0');
  const splitIndex = raw.length - value.scale;
  const whole = raw.slice(0, splitIndex);
  const frac = raw.slice(splitIndex).replace(/0+$/, '');
  return frac.length > 0 ? `${whole}.${frac}` : whole;
}

function multiplyScaled(a: ScaledDecimal, b: ScaledDecimal): ScaledDecimal {
  return {
    digits: a.digits * b.digits,
    scale: a.scale + b.scale,
  };
}

/**
 * Calculates exact unrounded ethanol grams and estimated alcohol-derived calories.
 */
export function calculateAlcoholMetrics(input: AlcoholCalculationInput): AlcoholCalculationResult {
  if (
    input.volumeMl === null ||
    input.volumeMl === undefined ||
    (typeof input.volumeMl === 'string' && input.volumeMl.trim().length === 0)
  ) {
    return {
      ok: false,
      code: 'missing_volume',
      message: 'Serving volume in ml is required before calculating.',
    };
  }

  if (
    input.abvPercentage === null ||
    input.abvPercentage === undefined ||
    (typeof input.abvPercentage === 'string' && input.abvPercentage.trim().length === 0)
  ) {
    return {
      ok: false,
      code: 'missing_abv',
      message: 'A valid ABV percentage is required before calculating.',
    };
  }

  const parsedVolume = parseNonNegativeDecimal(input.volumeMl);
  if (!parsedVolume) {
    return {
      ok: false,
      code: 'invalid_volume',
      message: 'Volume in ml must be a valid non-negative number.',
    };
  }

  const parsedAbv = parseNonNegativeDecimal(input.abvPercentage);
  if (!parsedAbv) {
    return {
      ok: false,
      code: 'invalid_abv',
      message: 'ABV percentage must be between 0 and 100.',
    };
  }

  const numericAbv = Number(formatScaledDecimal(parsedAbv));
  if (!Number.isFinite(numericAbv) || numericAbv < 0 || numericAbv > 100) {
    return {
      ok: false,
      code: 'invalid_abv',
      message: 'ABV percentage must be between 0 and 100.',
    };
  }

  // ethanol_grams = volume_ml * (abv_percentage / 100) * 0.789
  //               = volume_ml * abv_percentage * 0.00789
  const densityFactor: ScaledDecimal = { digits: 789n, scale: 5 };
  const caloriesFactor: ScaledDecimal = { digits: 7n, scale: 0 };

  const ethanolScaled = multiplyScaled(multiplyScaled(parsedVolume, parsedAbv), densityFactor);
  const caloriesScaled = multiplyScaled(ethanolScaled, caloriesFactor);

  const ethanolExact = formatScaledDecimal(ethanolScaled);
  const caloriesExact = formatScaledDecimal(caloriesScaled);

  return {
    ok: true,
    calculationVersion: ALCOHOL_CALCULATION_VERSION,
    volumeMl: Number(formatScaledDecimal(parsedVolume)),
    abvPercentage: numericAbv,
    ethanolGrams: Number(ethanolExact),
    ethanolGramsExact: ethanolExact,
    alcoholCalories: Number(caloriesExact),
    alcoholCaloriesExact: caloriesExact,
    calorieBasis: 'estimated_alcohol_derived',
  };
}

/**
 * Decimal-safe half-up rounding strictly for presentation formatting.
 * Never use this to round intermediate calculation values.
 */
export function roundDecimalForPresentation(value: number | string, decimals: number = 1): string {
  const safeDecimals = Math.max(0, Math.min(6, Math.trunc(decimals)));
  const parsed = parseNonNegativeDecimal(value);
  if (!parsed) {
    return safeDecimals === 0 ? '0' : `0.${'0'.repeat(safeDecimals)}`;
  }

  let roundedDigits: bigint;
  if (parsed.scale <= safeDecimals) {
    roundedDigits = parsed.digits * 10n ** BigInt(safeDecimals - parsed.scale);
  } else {
    const dropCount = parsed.scale - safeDecimals;
    const divisor = 10n ** BigInt(dropCount);
    const quotient = parsed.digits / divisor;
    const remainder = parsed.digits % divisor;
    const half = divisor / 2n;
    roundedDigits = remainder >= half ? quotient + 1n : quotient;
  }

  if (safeDecimals === 0) {
    return roundedDigits.toString();
  }

  const padded = roundedDigits.toString().padStart(safeDecimals + 1, '0');
  const splitIndex = padded.length - safeDecimals;
  return `${padded.slice(0, splitIndex)}.${padded.slice(splitIndex)}`;
}

export function formatEthanolGrams(ethanolGrams: number | string, decimals: number = 1): string {
  return `${roundDecimalForPresentation(ethanolGrams, decimals)} g`;
}

export function formatAlcoholCalories(
  alcoholCalories: number | string,
  decimals: number = 0,
): string {
  return `~${roundDecimalForPresentation(alcoholCalories, decimals)} kcal (alcohol-derived est.)`;
}
