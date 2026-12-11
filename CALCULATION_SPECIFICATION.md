# MIKO — Alcohol Calculation Specification

> **Status:** Specification locked in Phase 0; pure implementation and comprehensive unit tests scheduled for Phase 4 (`src/domain/calculations/`).

## Core Formulas

1. **Pure Alcohol (Ethanol in Grams):**
   ```text
   ethanol_grams = volume_ml * (abv_percentage / 100) * 0.789
   ```
2. **Alcohol-Derived Calories (Estimated):**
   ```text
   alcohol_calories = ethanol_grams * 7
   ```

## Calculation Rules

- Use decimal-safe arithmetic where practical; **never round intermediate calculations**.
- Round values **only at presentation time**.
- Validate `volume_ml >= 0` (non-negative; reject invalid/NaN/infinite inputs).
- Validate `0 <= abv_percentage <= 100`.
- Require valid ABV before performing any calculation.
- Clearly distinguish **estimated** alcohol-derived calories from **verified** total product nutrition.
- Never assume all products in a category share identical ABV.
- Store `volume_ml` and `abv_percentage` snapshots alongside `calculation_version` on every consumption entry.
- **Strict prohibition:** Never calculate or display safe drinking quantities, liver-safe limits, sobriety estimates, blood alcohol concentration fitness to drive, or medical diagnoses.
