# Changelog

## [Unreleased]

### Phase 0 — Project Foundation

- Initialized Git repository and Expo (`~58.1.2`), React Native (`0.88.2`), React (`19.3.0`), and strict TypeScript (`~6.0.3`) workspace.
- Configured Expo Router (`app/_layout.tsx`, `app/index.tsx`), `miko` URL scheme, and provisional `com.miko.stayaware` iOS/Android identifiers.
- Installed core stack dependencies (`expo-router`, `expo-secure-store`, `expo-sqlite`, `@tanstack/react-query`, `zustand`, `zod`, `@supabase/supabase-js`) and test/lint tooling (`jest`, `jest-expo`, `@testing-library/react-native`, `eslint`, `eslint-config-expo`, `prettier`).
- Created project directory architecture (`app/`, `src/config/`, `src/theme/`, `src/components/`, `src/domain/`, `src/services/`, `src/storage/`, `src/state/`, `src/utils/`, `assets/brand/`, `assets/fonts/`, `supabase/migrations/`, `__tests__/`).
- Added design-token foundation (`src/theme/tokens.ts`, `src/theme/index.ts`) with exact brand colors, light/dark themes, spacing, radii, shadows/elevation, and `Fredoka` + `Nunito Sans` typography tokens.
- Added individual transparent brand asset specifications (`assets/brand/ASSET_SPECIFICATIONS.md`, `src/theme/assets.ts`).
- Added client-safe environment configuration (`src/config/env.ts`, `.env.example`), configurable app defaults (`src/config/defaults.ts`: `en-IN`, `ml`/`grams`/`ABV %`, configurable jurisdiction age, `explicit_detection` conflict strategy), and EAS build baseline (`eas.json`).
- Added Phase 0 foundation screen (`app/index.tsx`) and Jest/RNTL test suite (`__tests__/phase0-foundation.test.tsx`).
- Authored synchronized Phase 0 documentation (`README.md`, `PROJECT_BLUEPRINT.md`, `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `DESIGN_SYSTEM.md`, `CALCULATION_SPECIFICATION.md`, `DATA_SOURCES.md`, `SECURITY_AND_PRIVACY.md`, `DEVELOPMENT_ROADMAP.md`, `CHANGELOG.md`).
