# MIKO — Development Roadmap

Work proceeds strictly sequentially. Each phase must be tested, documented, and approved before starting the next.

- **Phase 0: Repository inspection and project foundation** _(Approved & Committed: `e63a829`)_
- **Phase 1: Brand design system and reusable components** _(Approved & Committed: `9c50659`)_
- **Phase 2: Authentication and onboarding** _(Approved & Committed: `4b9fc24`)_
- **Phase 3: Database and beverage catalogue** _(Approved & Committed: `16019e3`)_
- **Phase 4: Consumption logging and calculation engine** _(Approved & Committed: `7d90ea2`)_
  - Authoritative server-side `evaluate_and_record_eligibility` RPC failing closed on `pending_legal_review`.
  - `consumption_sessions` & `consumption_entries` SQL migrations, composite ownership FK, dynamic `consumption_session_totals` view, audit triggers, and strict RLS.
  - Reused Phase 3 `BigInt` alcohol engine (`calculateAlcoholMetrics`) + dynamic `calculateSessionTotals`, snapshot preservation, and Zod validation.
  - Scoped SQLite local drafts, stable UUID idempotency keys, ordered retry sync queue, and remote Supabase repository.
  - Start Session, Add Beverage, Session Overview, Session History, and Entry Details screens.
- **Phase 5: Dashboard and insights** _(Current — Complete, awaiting review & approval)_
  - Personalized Home dashboard (`app/(protected)/home.tsx`), `7d`/`30d`/`90d`/`custom` Insights (`app/(protected)/insights.tsx`), accessible `MikoBarChart` + data table, `SyncStatusCard`, and `ProtectedBottomNav`.
  - Timezone-aware date ranges (`Intl.DateTimeFormat`), deduplicated local+remote aggregation (`src/domain/insights/`), missing-ABV exclusion rules, and zero-baseline period comparisons.
  - Bounded `SECURITY INVOKER` SQL RPCs (`202612110006_dashboard_insights_rpc.sql`), `insightsRepository.ts`, `useInsights.ts`, and per-user sync timestamps (`syncMetadata.ts`).
- **Phase 6: Offline support hardening and notifications**
  - Explicit conflict resolution UI for concurrent edits, connectivity auto-sync, notification preferences and scheduling.
- **Phase 7: Security, testing and quality assurance**
  - Live PostgreSQL/Supabase RLS verification, accessibility & contrast audit, device/simulator verification on iOS and Android.
- **Phase 8: Production builds and release preparation**
  - EAS Build profiles, store metadata, production environment verification, release checklist.
