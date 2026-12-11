# MIKO — Architecture

## High-Level Layers

1. **Routing & Presentation (`app/`, `src/components/`, `src/theme/`, `src/showcase/`):**
   - Expo Router file-based routing under `app/` with URL scheme `miko`.
   - Root layout (`app/_layout.tsx`) holds the native splash screen via `expo-splash-screen` until `useMikoFonts()` finishes loading `Fredoka` and `Nunito Sans`, then wraps the tree in `SafeAreaProvider`, `QueryClientProvider`, and `MikoThemeProvider` (defaulting to Warm Ivory light mode).
   - Semantic design system (`src/theme/tokens.ts`, `src/theme/ThemeProvider.tsx`, `src/theme/fonts.ts`, `src/theme/assets.ts`).
   - Reusable accessible UI component library (`src/components/`): typography, buttons, containers, inputs, feedback, bottom navigation, and brand wrappers.
   - Temporary Phase 1 showcase (`src/showcase/DesignSystemShowcase.tsx`, rendered at `app/index.tsx`) for verifying components and light/dark themes.
2. **Configuration (`src/config/`):**
   - `env.ts`: Client-safe `EXPO_PUBLIC_*` variable reader (no service-role keys).
   - `defaults.ts`: Configurable default locale (`en-IN`), default units (`ml`, `grams`, `abv_percentage`), configurable jurisdiction legal-age rules, and `explicit_detection` sync conflict policy.
3. **Domain & Calculation Engine (`src/domain/`):**
   - `calculations/`: Pure, versioned, decimal-safe alcohol and alcohol-derived calorie calculations (Phase 4).
   - `validation/`: Zod schemas for ABV, volume, consumption entries, and submissions.
   - `models/`: Shared domain types and verification status definitions.
4. **Services & Providers (`src/services/`):**
   - `supabase/`: Client initialization using `expo-secure-store` for auth tokens and public `EXPO_PUBLIC_*` env vars (Phase 2+).
   - `catalogProvider/`: Abstraction layer decoupling external/verified beverage data sources from UI and storage (Phase 3).
5. **Local Persistence & Sync (`src/storage/`):**
   - `sqlite/`: Offline consumption drafts, pending sync action queue, cached catalogue entries (Phase 6).
   - `sync/`: Idempotent synchronization with retry, duplicate prevention, and **explicit conflict detection** for simultaneous edits.
6. **State Management (`src/state/`):**
   - TanStack Query for remote server state; Zustand for local UI and draft state.
7. **Backend (`supabase/migrations/`):**
   - PostgreSQL schema migrations, audit trails (`data_change_logs`), and Row Level Security policies (Phase 3).
