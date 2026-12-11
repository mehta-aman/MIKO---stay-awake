# MIKO — Alcohol Calculation Specification

> **Status:** Implemented and unit-tested in Phase 3 across TypeScript (`src/domain/calculations/alcoholCalculator.ts`, `CALCULATION_VERSION = '1.0.0'`) and PostgreSQL `NUMERIC` functions (`202612110002_beverage_catalogue.sql`).

## Core Formulas

1. **Pure Alcohol (Ethanol in Grams):**
   ```text
   ethanol_grams = volume_ml * (abv_percentage / 100) * 0.789
   ```
2. **Alcohol-Derived Calories (Estimated):**
   ```text
   alcohol_calories = ethanol_grams * 7
   ```

## Implementation Details

- **Decimal-Safe Arithmetic:**
  - **TypeScript (`src/domain/calculations/alcoholCalculator.ts`):** Uses exact base-10 `BigInt` scaled integer arithmetic (`volume * abv * 789 / 100000` and `* 7`) to avoid IEEE-754 binary floating-point drift (e.g., `330 * (5 / 100) * 0.789` produces exact `'13.0185'` and `'91.1295'`).
  - **PostgreSQL (`calculate_ethanol_grams`, `calculate_alcohol_calories`):** Uses exact `NUMERIC` arithmetic (`IMMUTABLE STRICT`) rejecting negative volumes or out-of-range ABV.
- **No Premature Rounding:** Intermediate values retain full decimal precision; `roundDecimalForPresentation()` applies decimal-safe half-up rounding strictly at presentation time (`formatEthanolGrams`, `formatAlcoholCalories`).
- **Validation Rules:**
  - Rejects `null`/`undefined`/empty ABV (`missing_abv`) or volume (`missing_volume`).
  - Rejects negative, `NaN`, or infinite inputs (`invalid_volume`, `invalid_abv`).
  - Requires `0 <= abv_percentage <= 100` and `volume_ml >= 0`.
  - Allows `0` volume or `0%` ABV cleanly returning `0`.
- **Estimated vs. Verified Distinction:** Alcohol-derived calories are always labeled `calorieBasis: 'estimated_alcohol_derived'` and displayed separately from verified total beverage nutrition (`beverage_nutrition`).
- **Aggregation & Missing-ABV Exclusions (`src/domain/insights/aggregator.ts`):**
  - Reuses `calculateSessionTotals()` and `sumExactDecimals()` (`BigInt` decimal addition) without introducing any secondary floating-point formula.
  - Entries missing ABV (`abvPercentage === null` or outside `0..100`) are included in recorded session/entry counts and recorded beverage volume (`ml`), but strictly **excluded** from `totalEthanolGrams` and `totalAlcoholCalories` — never treated as `0%` ABV.
  - Dashboard and Insights banners display `excludedMissingAbv.excludedCount` and its explanation transparently whenever entries lack ABV.
  - Period comparisons return `percentageDelta: null` with `baselineStatus: 'zero_baseline'` when the previous period baseline is zero (`0` sessions, `0 ml`, `0 g`), preventing divide-by-zero errors or misleading percentages.
- **Strict Prohibition:** Never computes or displays safe drinking quantities, liver-safe limits, sobriety estimates, blood alcohol concentration fitness to drive, or medical diagnoses.
