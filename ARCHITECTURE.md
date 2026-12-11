# MIKO — Architecture

## High-Level Layers

1. **Routing & Presentation (`app/`, `src/components/`, `src/theme/`):**
   - Expo Router file-based routing under `app/` with URL scheme `miko`.
   - Root providers in `app/_layout.tsx` (`SafeAreaProvider`, `QueryClientProvider`).
   - Design tokens (`src/theme/tokens.ts`, `src/theme/index.ts`) and brand asset manifest (`src/theme/assets.ts`).
2. **Configuration (`src/config/`):**
   - `env.ts`: Client-safe `EXPO_PUBLIC_*` variable reader (no service-role keys).
   - `defaults.ts`: Configurable default locale (`en-IN`), default units (`ml`, `grams`, `abv_percentage`), configurable jurisdiction legal-age rules, and `explicit_detection` sync conflict policy.
3. **Domain & Calculation Engine (`src/domain/`):**
   - `calculations/`: Pure, versioned, decimal-safe alcohol and alcohol-derived calorie calculations.
   - `validation/`: Zod schemas for ABV, volume, consumption entries, and submissions.
   - `models/`: Shared domain types and verification status definitions.
4. **Services & Providers (`src/services/`):**
   - `supabase/`: Client initialization using `expo-secure-store` for auth tokens and public `EXPO_PUBLIC_*` env vars.
   - `catalogProvider/`: Abstraction layer decoupling external/verified beverage data sources from UI and storage.
5. **Local Persistence & Sync (`src/storage/`):**
   - `sqlite/`: Offline consumption drafts, pending sync action queue, cached catalogue entries.
   - `sync/`: Idempotent synchronization with retry, duplicate prevention, and **explicit conflict detection** for simultaneous edits (never silently overwriting user records).
6. **State Management (`src/state/`):**
   - TanStack Query for remote server state; Zustand for local UI and draft state.
7. **Backend (`supabase/migrations/`):**
   - PostgreSQL schema migrations, audit trails (`data_change_logs`), and Row Level Security policies.

## Current Phase 0 Implementation

- `app/_layout.tsx`: SafeAreaProvider + TanStack QueryClientProvider + Expo Router Stack.
- `app/index.tsx`: Minimal Phase 0 foundation screen displaying brand palette tokens, default locale/units, typography targets, and asset placeholder count.
- `src/theme/`: Design-token foundation (`tokens.ts`, `assets.ts`, `index.ts`).
- `src/config/`: `env.ts` and `defaults.ts`.
