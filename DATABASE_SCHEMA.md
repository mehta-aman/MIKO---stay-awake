# MIKO — Database Schema Specification

> **Status:** Phase 6 migrations authored under `supabase/migrations/` (`0001`–`0007`). Static/unit checks passed; remote schema tables and RLS are live on the connected Supabase project, and runtime multi-user JWT verification remains open for Phase 7.

## Migrations

1. [202612110001_user_account_and_eligibility.sql](./supabase/migrations/202612110001_user_account_and_eligibility.sql) — User accounts, preferences, versioned jurisdiction policies, eligibility checks, immutable consent ledger, and audit log.
2. [202612110002_beverage_catalogue.sql](./supabase/migrations/202612110002_beverage_catalogue.sql) — Beverage categories, brands, data sources, products, verifications, nutrition, user correction submissions, search indexes, and PostgreSQL `NUMERIC` alcohol math helpers.
3. [202612110003_rls_policies.sql](./supabase/migrations/202612110003_rls_policies.sql) — RLS policies for user, eligibility, consent, and beverage catalogue tables.
4. [202612110004_authoritative_eligibility_rpc.sql](./supabase/migrations/202612110004_authoritative_eligibility_rpc.sql) — Structured policy rules for `2026.02-in-draft` (`pending_legal_review` preserved) and `SECURITY DEFINER` RPC `evaluate_and_record_eligibility` that fails closed when `legal_review_status <> 'approved'`.
5. [202612110005_consumption_logging.sql](./supabase/migrations/202612110005_consumption_logging.sql) — `consumption_sessions`, `consumption_entries`, `consumption_session_totals` (`security_invoker = true` dynamic view), composite ownership FK, decimal-safe calculation trigger, audit triggers, and strict RLS.
6. [202612110006_dashboard_insights_rpc.sql](./supabase/migrations/202612110006_dashboard_insights_rpc.sql) — Bounded `SECURITY INVOKER` query RPCs (`get_bounded_consumption_sessions`, `get_bounded_consumption_entries`, `get_period_consumption_summary`) enforcing caller RLS and `auth.uid() = user_id AND public.is_eligible_authenticated_user()`.
7. [202612110007_fix_eligibility_rpc_ambiguity.sql](./supabase/migrations/202612110007_fix_eligibility_rpc_ambiguity.sql) — Qualifies `jurisdiction_policy_versions` columns (`jpv.`) and sets `#variable_conflict use_column` in `evaluate_and_record_eligibility` to resolve PostgreSQL `42702` (`column reference "legal_review_status" is ambiguous`).

## Session Totals Strategy (No Duplicate Stored Totals)

`consumption_sessions` intentionally does **not** store mutable `total_ethanol_grams` or `total_alcohol_calories` columns that could drift from entries. Instead:

- **PostgreSQL:** `public.consumption_session_totals` (`WITH (security_invoker = true)`) dynamically aggregates `COUNT(e.id)`, `SUM(e.volume_ml)`, `SUM(e.ethanol_grams)`, and `SUM(e.alcohol_calories)` from `consumption_entries`.
- **Client:** `calculateSessionTotals()` (`src/domain/calculations/sessionTotals.ts`) dynamically aggregates active local entries with exact `BigInt` decimal summation.

## Phase 4 Consumption Tables

| Table / View                 | Purpose                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `consumption_sessions`       | Drinking occasion records (`id`, `user_id`, `title`, `started_at`, `ended_at`, `status`, `client_revision`, unique `(id, user_id)` for child FK ownership enforcement).                                                                                                                                                                                                          |
| `consumption_entries`        | Individual consumption entries with `beverage_id` (nullable), immutable beverage/brand/category/ABV/source/verification snapshots, `volume_ml`, trigger-computed `NUMERIC` `ethanol_grams` & `alcohol_calories`, `calculation_version`, `consumed_at`, `notes`, `client_idempotency_key` (`UNIQUE (user_id, client_idempotency_key)`), and composite FK `(session_id, user_id)`. |
| `consumption_session_totals` | `security_invoker = true` SQL view computing live per-session totals under caller RLS.                                                                                                                                                                                                                                                                                           |

## Phase 5 Bounded Insights RPCs

| RPC Function                       | Security Mode      | Purpose                                                                                                                         |
| ---------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `get_bounded_consumption_sessions` | `SECURITY INVOKER` | Returns caller-owned non-archived sessions within UTC `[p_start_at, p_end_at]` without downloading entire user history.         |
| `get_bounded_consumption_entries`  | `SECURITY INVOKER` | Returns caller-owned entries within UTC `[p_start_at, p_end_at]` for client-side timezone-local bucketing and category metrics. |
| `get_period_consumption_summary`   | `SECURITY INVOKER` | Computes SQL `NUMERIC` `session_count`, `entry_count`, `total_volume_ml`, `total_ethanol_grams`, and `total_alcohol_calories`.  |
