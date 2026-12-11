# Changelog

## [Unreleased]

### Phase 3 — Database & Beverage Catalogue

- Committed Phase 2 (`feat: implement authentication and onboarding - phase 2`, `4b9fc24`).
- Authored PostgreSQL migrations (`supabase/migrations/202612110001_user_account_and_eligibility.sql`, `202612110002_beverage_catalogue.sql`, `202612110003_rls_policies.sql`) with UUID keys, unique constraints, search indexes, immutable consent/audit triggers, `NUMERIC` alcohol helpers, and RLS on all 13 tables.
- Hardened public env URL validation in `src/config/env.ts` so malformed/placeholder URLs never crash `createClient`.
- Implemented pure, decimal-safe `BigInt` scaled alcohol calculation engine (`src/domain/calculations/alcoholCalculator.ts`, v`1.0.0`) and presentation-only rounding helpers.
- Implemented beverage catalogue domain models (`src/domain/models/catalogue.ts`), provider abstraction (`src/services/catalogProvider/`), live Supabase PostgreSQL provider, Open Food Facts ODbL staging adapter, isolated development fixture provider, and TanStack Query hooks (`src/hooks/useBeverageCatalogue.ts`).
- Built Explore (`app/(protected)/explore.tsx`) and Beverage Detail (`app/(protected)/beverage/[id].tsx`) screens distinguishing verified data, estimated alcohol-derived calories, missing/not-supplied fields, and development fixtures.
- Added Phase 3 test suite (`__tests__/phase3-database-catalogue.test.tsx`) and updated all 8 required docs.

### Phase 2 — Authentication & Onboarding

- Committed Phase 1 (`feat: implement MIKO design system and components - phase 1`, `9c50659`).
- Implemented Supabase Auth + SecureStore chunked storage, `miko://` deep links, India state-level jurisdiction resolver, SQLite onboarding persistence, and explicit access-gate routing.

### Phase 1 — Brand Design System & Reusable Components

- Switched to Node `v24.24.0` LTS and committed Phase 0 (`e63a829`); implemented tokens, Fredoka/Nunito Sans font loading, 25 components, and showcase.

### Phase 0 — Project Foundation

- Initialized Expo, TypeScript, Expo Router, core dependencies, `.env.example`, configurable defaults, EAS config, and initial docs.
