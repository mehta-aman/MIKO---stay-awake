# MIKO — Architecture

## High-Level Layers

1. **Routing & Presentation (`app/`, `src/components/`, `src/theme/`, `src/showcase/`):**
   - Expo Router file-based routing under `app/` with `miko://` deep linking:
     - `app/index.tsx`: Splash & gate dispatcher.
     - `app/(auth)/`: `sign-in`, `sign-up`, `verify-email`, `forgot-password`, `reset-password`.
     - `app/onboarding/`: `index` (welcome), `slides` (3 intro slides), `eligibility` (DOB + country + state), `preferences` (locale/units/theme), `consent` (privacy disclosure + separate optional toggles).
     - `app/(protected)/`: Access-gated shell (`_layout.tsx` enforces `evaluateAccessGate`; `home.tsx` provides Phase 2 verified session & sign-out shell).
     - `app/design-system.tsx`: Development component showcase route.
   - Root layout (`app/_layout.tsx`) holds splash until `useMikoFonts()` finishes loading `Fredoka` and `Nunito Sans`, bootstraps Supabase session & SQLite onboarding state, subscribes to `Linking` `miko://` URLs, and wraps providers (`SafeAreaProvider`, `QueryClientProvider`, `MikoThemeProvider`).
2. **Configuration (`src/config/`):**
   - `env.ts`: Client-safe `EXPO_PUBLIC_*` variable reader (never bundles service-role keys).
   - `defaults.ts`: Configurable default locale (`en-IN`), default units (`ml`, `grams`, `abv_percentage`), configurable jurisdiction legal-age flags, and `explicit_detection` conflict policy.
3. **Domain & Validation (`src/domain/`):**
   - `jurisdiction/`: Versioned policy registry (`policies.ts`) and pure `resolveJurisdictionEligibility` / `calculateAgeYears` resolver (`resolver.ts`).
   - `routing/`: Pure `evaluateAccessGate` access-control evaluator (`accessGate.ts`).
   - `validation/`: Zod schemas for email, password, sign-in, sign-up, forgot-password, and reset-password (`auth.ts`).
   - `models/`: Typed onboarding progress, preference, and consent structures (`onboarding.ts`).
   - `calculations/`: Pure, versioned, decimal-safe alcohol and calorie engine (Phase 4).
4. **Services & Providers (`src/services/`):**
   - `supabase/`:
     - `secureStorage.ts`: Chunk-aware `expo-secure-store` storage adapter.
     - `client.ts`: Public-key Supabase client factory (returns `null` safely when `.env` is unconfigured).
     - `authService.ts`: Sign up, sign in, resend verification, password recovery, password update, sign out, session restore, and auth change subscription.
     - `deepLinks.ts`: Parses and exchanges `miko://auth/callback` and `miko://auth/reset-password` URLs.
   - `catalogProvider/`: Beverage data-source abstraction (Phase 3).
5. **Local Persistence & State (`src/storage/`, `src/state/`):**
   - `onboardingStorage.ts`: Scoped SQLite (`expo-sqlite`) persistence of onboarding step, slide index, eligibility result, preferences, and timestamped consent records.
   - `useAppSessionStore.ts`: Zustand store coordinating auth state, deep-link recovery mode, and onboarding persistence.
   - TanStack Query for remote server state.
6. **Backend (`supabase/migrations/`):**
   - PostgreSQL schema migrations, audit trails (`data_change_logs`), and Row Level Security policies (Phase 3).
