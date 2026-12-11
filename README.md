# MIKO — Stay aware. Stay ahead.

MIKO is a React Native mobile-first alcohol awareness and personal consumption tracking application built with Expo and TypeScript for iOS (primary) and Android.

> **Important scope notice:** MIKO helps users understand, record, and review their alcohol consumption. It is not a medical diagnostic tool and never communicates safe drinking quantities, liver-safe limits, or fitness to drive.

## Current Status

- **Completed:** Phase 0 (Expo + TypeScript foundation, committed) & Phase 1 (Brand design system, `Fredoka` + `Nunito Sans` font loading, light/dark themes, reusable component library, and temporary showcase screen).
- **Approved Assets Pending:** Individual transparent MIKO logo/wordmark and 9 meerkat expression files in `assets/brand/` (see [assets/brand/ASSET_SPECIFICATIONS.md](./assets/brand/ASSET_SPECIFICATIONS.md)).

## Technology Stack

- **Mobile Framework:** Expo (`~58.1.2`), React Native (`0.88.2`), React (`19.3.0`), TypeScript (`~6.0.3`), Node.js `v24.24.0` LTS
- **Navigation:** Expo Router (`~58.0.35`)
- **Typography & UI:** `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito-sans`, `expo-font`, `expo-splash-screen`, `@expo/vector-icons`
- **State & Validation:** TanStack Query (`^5.108.7`), Zustand (`^5.1.0`), Zod (`^4.6.7`)
- **Backend & Local Storage:** Supabase (`@supabase/supabase-js`), `expo-secure-store`, `expo-sqlite`
- **Testing & Quality:** Jest (`^30.5.2`), `jest-expo`, React Native Testing Library (`^14.1.1`), ESLint, Prettier

## Getting Started

1. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (when enabling Phases 2–3).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run quality checks:
   ```bash
   npm run typecheck
   npm run lint
   npm run format:check
   npm test
   ```
4. Start the Expo development server (currently displays the Phase 1 Design System Showcase):
   ```bash
   npx expo start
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
