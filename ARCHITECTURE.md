# MIKO — Architecture

## High-Level Layers

1. **Routing & Presentation (`app/`, `src/components/`, `src/navigation/`, `src/theme/`, `src/showcase/`):**
   - Expo Router file-based routing under `app/` with `miko://` deep linking and `navigateBackSafely` (`src/navigation/safeBack.ts`) preventing empty-stack dead ends:
     - `app/index.tsx`: Splash & gate dispatcher.
     - `app/(auth)/`: `sign-in`, `sign-up`, `verify-email`, `forgot-password`, `reset-password`.
     - `app/onboarding/`: `index`, `slides`, `eligibility`, `preferences`, `consent`.
     - `app/(protected)/`: Access-gated routes (`_layout.tsx`, `home.tsx`, `explore.tsx`, `insights.tsx`, `beverage/[id].tsx`, `sessions/index.tsx`, `sessions/start.tsx`, `sessions/[id].tsx`, `sessions/[id]/add.tsx`, `entries/[entryId].tsx`).
     - `src/components/insights/`: `MikoBarChart.tsx` (accessible chart + text table), `SyncStatusCard.tsx`, `ProtectedBottomNav.tsx` (wrapping `MikoTabBar`).
     - `app/design-system.tsx` & `app/progress.tsx`: Development showcase and progress preview hub.
2. **Domain & Calculations (`src/domain/`):**
   - `calculations/`: Pure `BigInt` decimal-safe `alcoholCalculator.ts` (v`1.0.0`) + dynamic `sessionTotals.ts` (`calculateSessionTotals`, `sumExactDecimals`).
   - `insights/`: Timezone-aware date ranges & period comparisons (`dateRanges.ts`) and deduplicated aggregation (`aggregator.ts`) generating `DashboardAndInsightsSnapshot`.
   - `jurisdiction/`: Versioned policy registry (`policies.ts`) and pure `resolveJurisdictionEligibility` (`resolver.ts`).
   - `routing/`: Pure `evaluateAccessGate` (`accessGate.ts`).
   - `validation/`: Zod schemas for auth (`auth.ts`) and consumption sessions/entries (`consumption.ts`).
   - `models/`: `onboarding.ts`, `catalogue.ts`, `consumption.ts`, `insights.ts`.
3. **Services (`src/services/`):**
   - `supabase/`: SecureStore adapter, client, auth service, deep links, and `eligibilityService.ts` (`evaluate_and_record_eligibility` RPC).
   - `catalogProvider/`: Provider abstraction, Supabase catalogue provider, dev fixture provider, Open Food Facts adapter.
   - `consumption/`: `supabaseConsumptionRepository.ts` and `consumptionService.ts` (offline-first CRUD with snapshots).
   - `insights/`: `insightsRepository.ts` (bounded UTC query retrieval merging remote records with scoped local SQLite drafts without double-counting).
4. **Local Persistence, Sync & Hooks (`src/storage/`, `src/hooks/`, `src/state/`):**
   - `onboardingStorage.ts` & `consumptionStorage.ts`: Scoped Expo SQLite drivers (`.ts` native SQLite, `.web.ts` web preview fallback).
   - `sync/consumptionSyncEngine.ts` & `sync/syncMetadata.ts`: Ordered, idempotent queue processor preserving local drafts on failure and recording per-user last successful sync timestamp (`miko_last_sync_<userId>`).
   - `useBeverageCatalogue.ts`, `useConsumption.ts`, & `useInsights.ts`: TanStack Query hooks with invalidation across consumption and insights caches.
5. **Backend (`supabase/migrations/`):**
   - Migrations `0001`–`0006` covering auth/eligibility/consent, catalogue, authoritative eligibility RPC, consumption tables, bounded insights RPCs, and RLS.
