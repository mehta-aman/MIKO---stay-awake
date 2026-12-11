# MIKO — Architecture

## High-Level Layers

1. **Routing & Presentation (`app/`, `src/components/`, `src/theme/`, `src/showcase/`):**
   - Expo Router file-based routing under `app/` with `miko://` deep linking:
     - `app/index.tsx`: Splash & gate dispatcher.
     - `app/(auth)/`: `sign-in`, `sign-up`, `verify-email`, `forgot-password`, `reset-password`.
     - `app/onboarding/`: `index`, `slides`, `eligibility`, `preferences`, `consent`.
     - `app/(protected)/`: Access-gated routes (`_layout.tsx`, `home.tsx`, `explore.tsx`, `beverage/[id].tsx`).
     - `app/design-system.tsx`: Development component showcase.
   - Root layout (`app/_layout.tsx`) gates UI on `useMikoFonts()`, bootstraps SecureStore auth & SQLite onboarding state, and handles `miko://` deep links.
2. **Configuration (`src/config/`):**
   - `env.ts`: Client-safe `EXPO_PUBLIC_*` variable reader validating URL format and ignoring placeholder values.
   - `defaults.ts`: Configurable locale (`en-IN`), units (`ml`, `grams`, `abv_percentage`), jurisdiction rules, and `explicit_detection` sync policy.
3. **Domain & Calculations (`src/domain/`):**
   - `calculations/`: Pure, versioned (`1.0.0`), decimal-safe `BigInt` scaled alcohol & alcohol-derived calorie calculator (`alcoholCalculator.ts`).
   - `jurisdiction/`: Versioned policy registry (`policies.ts`) and pure `resolveJurisdictionEligibility` (`resolver.ts`).
   - `routing/`: Pure `evaluateAccessGate` access-control evaluator (`accessGate.ts`).
   - `validation/`: Zod auth schemas (`auth.ts`).
   - `models/`: Typed `onboarding.ts` and `catalogue.ts` entities.
4. **Services & Providers (`src/services/`):**
   - `supabase/`: Chunked `expo-secure-store` adapter (`secureStorage.ts`), `client.ts`, `authService.ts`, `deepLinks.ts`.
   - `catalogProvider/`: Provider abstraction (`types.ts`), live Supabase PostgreSQL provider (`supabaseCatalogProvider.ts`), isolated development fixture provider (`devFixtureCatalogProvider.ts`), Open Food Facts ODbL staging mapper (`openFoodFactsAdapter.ts`), and `resolveCatalogProvider` (`index.ts`).
5. **Hooks, Local Persistence & State (`src/hooks/`, `src/storage/`, `src/state/`):**
   - `useBeverageCatalogue.ts`: TanStack Query hooks for categories, brands, paginated search, and product detail.
   - `onboardingStorage.ts`: Scoped SQLite (`expo-sqlite`) onboarding progress persistence.
   - `useAppSessionStore.ts`: Zustand session & onboarding store.
6. **Backend (`supabase/migrations/`):**
   - Version-controlled PostgreSQL migrations (`0001`–`0003`) defining tables, constraints, indexes, immutable triggers, `NUMERIC` calculation helpers, and RLS policies.
