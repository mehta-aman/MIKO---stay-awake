# Changelog

## [Unreleased]

### Phase 5 — Personal Dashboard & Insights

- Committed Phase 4 (`feat: implement consumption logging and personal tracking - phase 4`, `7d90ea2`).
- Authored `supabase/migrations/202612110006_dashboard_insights_rpc.sql` adding `get_bounded_consumption_sessions`, `get_bounded_consumption_entries`, and `get_period_consumption_summary` (`SECURITY INVOKER` under caller RLS).
- Implemented `src/domain/models/insights.ts`, `src/domain/insights/dateRanges.ts` (DST/IST-safe timezone boundary calculation via `Intl.DateTimeFormat`), `src/domain/insights/aggregator.ts` (deduplication, missing-ABV exclusion reporting, zero-baseline comparison handling), and exported `sumExactDecimals` in `src/domain/calculations/sessionTotals.ts`.
- Implemented `src/storage/sync/syncMetadata.ts`, updated `consumptionSyncEngine.ts` and `useConsumption.ts` cache invalidation, and built `src/services/insights/insightsRepository.ts` + `src/hooks/useInsights.ts`.
- Built `src/components/insights/MikoBarChart.tsx`, `SyncStatusCard.tsx`, and `ProtectedBottomNav.tsx`; rebuilt `app/(protected)/home.tsx` and built `app/(protected)/insights.tsx`, integrating bottom navigation across protected tabs.
- Added Phase 5 test suite (`__tests__/phase5-dashboard-insights.test.tsx`) and updated documentation.

### Phase 4 — Consumption Logging & Personal Tracking

- Committed Phase 3 (`feat: implement database and beverage catalogue - phase 3`, `16019e3`).
- Authored `supabase/migrations/202612110004_authoritative_eligibility_rpc.sql` implementing server-side `evaluate_and_record_eligibility` RPC failing closed on `pending_legal_review` and keeping draft India thresholds unchanged.
- Authored `supabase/migrations/202612110005_consumption_logging.sql` adding `consumption_sessions`, `consumption_entries`, composite ownership FK `(session_id, user_id)`, `consumption_session_totals` (`security_invoker = true` view), decimal-safe trigger calculation, audit triggers, and RLS.
- Implemented client RPC wrapper (`src/services/supabase/eligibilityService.ts`) wired into `app/onboarding/eligibility.tsx`.
- Implemented consumption domain models (`src/domain/models/consumption.ts`), Zod schemas (`src/domain/validation/consumption.ts`), and dynamic `BigInt` session total aggregation (`src/domain/calculations/sessionTotals.ts`) reusing Phase 3 calculation logic.
- Implemented scoped SQLite offline storage (`src/storage/consumptionDriver.ts`, `consumptionDriver.web.ts`, `consumptionStorage.ts`), ordered idempotent sync engine (`src/storage/sync/consumptionSyncEngine.ts`), Supabase repository (`src/services/consumption/supabaseConsumptionRepository.ts`), consumption service (`src/services/consumption/consumptionService.ts`), and TanStack Query hooks (`src/hooks/useConsumption.ts`).
- Built Start Session (`app/(protected)/sessions/start.tsx`), Add Beverage (`app/(protected)/sessions/[id]/add.tsx`), Session Overview (`app/(protected)/sessions/[id].tsx`), Session History (`app/(protected)/sessions/index.tsx`), and Entry Details (`app/(protected)/entries/[entryId].tsx`) screens.
- Added Phase 4 test suite (`__tests__/phase4-consumption-logging.test.tsx`) and updated documentation.

### Phase 3 — Database & Beverage Catalogue

- Committed Phase 2 (`4b9fc24`); built PostgreSQL catalogue/user migrations (`0001`–`0003`), RLS, decimal-safe alcohol engine, catalogue provider abstraction, Explore & Detail screens, and MacBook web preview.

### Phase 2 — Authentication & Onboarding

- Committed Phase 1 (`9c50659`); implemented Supabase Auth, SecureStore chunked persistence, `miko://` deep links, India state-level age resolver, SQLite onboarding persistence, and access gates.

### Phase 1 — Brand Design System & Reusable Components

- Switched to Node `v24.24.0` LTS and committed Phase 0 (`e63a829`); implemented tokens, Fredoka/Nunito Sans font loading, 25 components, and showcase.

### Phase 0 — Project Foundation

- Initialized Expo, TypeScript, Expo Router, core dependencies, `.env.example`, configurable defaults, EAS config, and initial docs.
