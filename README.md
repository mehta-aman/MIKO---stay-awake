# MIKO — Stay aware. Stay ahead.

MIKO is a React Native mobile-first alcohol awareness and personal consumption tracking application built with Expo and TypeScript for iOS (primary) and Android.

> **Important scope notice:** MIKO helps users understand, record, and review their alcohol consumption. It is not a medical diagnostic tool and never communicates safe drinking quantities, liver-safe limits, or fitness to drive.

## Current Status

- **Completed:**
  - Phase 0: Expo + TypeScript foundation (`e63a829`)
  - Phase 1: Brand design system & reusable components (`9c50659`)
  - Phase 2: Supabase authentication, SecureStore session handling, configurable jurisdiction eligibility, onboarding flow, and protected access gates (`4b9fc24`)
  - Phase 3: Supabase PostgreSQL migrations + RLS policies, decimal-safe alcohol calculation engine, beverage catalogue provider layer, Explore & Beverage Detail screens
- **Approved Assets Pending:** Individual transparent MIKO logo/wordmark and 9 meerkat expression files in `assets/brand/` (see [assets/brand/ASSET_SPECIFICATIONS.md](./assets/brand/ASSET_SPECIFICATIONS.md)).

## Technology Stack

- **Mobile Framework:** Expo (`~58.1.2`), React Native (`0.88.2`), React (`19.3.0`), TypeScript (`~6.0.3`), Node.js `v24.24.0` LTS
- **Navigation:** Expo Router (`~58.0.35`) with `miko://` deep linking
- **Typography & UI:** `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito-sans`, `expo-font`, `expo-splash-screen`, `@expo/vector-icons`
- **State & Validation:** TanStack Query (`^5.108.7`), Zustand (`^5.1.0`), Zod (`^4.6.7`)
- **Backend & Local Storage:** Supabase (`@supabase/supabase-js`), PostgreSQL + RLS (`supabase/migrations/`), `expo-secure-store`, `expo-sqlite`
- **Testing & Quality:** Jest (`^30.5.2`), `jest-expo`, React Native Testing Library (`^14.1.1`), ESLint, Prettier

## Supabase Setup Requirements

1. Copy `.env.example` to `.env` and populate your Supabase project's public client values:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - Never add `SUPABASE_SERVICE_ROLE_KEY` to `.env` or client code.
2. Apply migrations in `supabase/migrations/` (`0001`, `0002`, `0003`) to your Supabase PostgreSQL instance and run live RLS verification tests against real authenticated vs ineligible user roles.
3. In your Supabase Dashboard (**Authentication → URL Configuration**), register `miko://auth/callback` and `miko://auth/reset-password`.
4. When `.env` credentials are absent in non-production environments, Auth screens show an explicit configuration notice (never faking sessions) and Explore clearly labels any development fixtures.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run quality checks:
   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   ```
3. Verify iOS bundle compilation:
   ```bash
   npx expo export --platform ios
   ```

## Documentation Index

- [PROJECT_BLUEPRINT.md](./PROJECT_BLUEPRINT.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
- [CALCULATION_SPECIFICATION.md](./CALCULATION_SPECIFICATION.md)
- [DATA_SOURCES.md](./DATA_SOURCES.md)
- [SECURITY_AND_PRIVACY.md](./SECURITY_AND_PRIVACY.md)
- [DEVELOPMENT_ROADMAP.md](./DEVELOPMENT_ROADMAP.md)
- [CHANGELOG.md](./CHANGELOG.md)
