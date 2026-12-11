# MIKO — Architecture

## High-Level Layers

1. **Routing & Presentation (`app/`, `src/components/`, `src/theme/`, `src/showcase/`):**
   - Expo Router file-based routing under `app/` with `miko://` deep linking:
     - `app/index.tsx`: Splash & gate dispatcher.
     - `app/(auth)/`: `sign-in`, `sign-up`, `verify-email`, `forgot-password`, `reset-password`.
     - `app/onboarding/`: `index`, `slides`, `eligibility`, `preferences`, `consent`.
     - `app/(protected)/`: Access-gated routes (`_layout.tsx`, `home.tsx`, `explore.tsx`, `beverage/[id].tsx`, `sessions/index.tsx`, `sessions/start.tsx`, `sessions/[id].tsx`, `sessions/[id]/add.tsx`, `entries/[entryId].tsx`).
     - `app/design-system.tsx` & `app/progress.tsx`: Development showcase and progress preview hub.
2. **Domain & Calculations (`src/domain/`):**
   - `calculations/`: Pure `BigInt` decimal-safe `alcoholCalculator.ts` (v`1.0.0`) + dynamic `sessionTotals.ts`.
   - `jurisdiction/`: Versioned policy registry (`policies.ts`) and pure `resolveJurisdictionEligibility` (`resolver.ts`).
   - `routing/`: Pure `evaluateAccessGate` (`accessGate.ts`).
   - `validation/`: Zod schemas for auth (`auth.ts`) and consumption sessions/entries (`consumption.ts`).
   - `models/`: `onboarding.ts`, `catalogue.ts`, `consumption.ts`.
3. **Services (`src/services/`):**
   - `supabase/`: SecureStore adapter, client, auth service, deep links, and `eligibilityService.ts` (`evaluate_and_record_eligibility` RPC).
   - `catalogProvider/`: Provider abstraction, Supabase catalogue provider, dev fixture provider, Open Food Facts adapter.
   - `consumption/`: `supabaseConsumptionRepository.ts` and `consumptionService.ts` (offline-first CRUD with snapshots).
4. **Local Persistence, Sync & Hooks (`src/storage/`, `src/hooks/`, `src/state/`):**
   - `onboardingStorage.ts` & `consumptionStorage.ts`: Scoped Expo SQLite drivers (`.ts` native SQLite, `.web.ts` web preview fallback).
   - `sync/consumptionSyncEngine.ts`: Ordered, idempotent queue processor preserving local drafts on failure.
   - `useBeverageCatalogue.ts` & `useConsumption.ts`: TanStack Query hooks.
5. **Backend (`supabase/migrations/`):**
   - Migrations `0001`–`0005` covering auth/eligibility/consent, catalogue, authoritative eligibility RPC, consumption tables, and RLS.
