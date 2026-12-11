# MIKO — Development Roadmap

Work proceeds strictly sequentially. Each phase must be tested, documented, and approved before starting the next.

- **Phase 0: Repository inspection and project foundation** _(Current — Complete, awaiting review & approval)_
  - Git initialization, Expo (`~58.1.2`) + React Native (`0.88.2`) + strict TypeScript (`~6.0.3`), Expo Router (`miko` scheme, `com.miko.stayaware` identifiers), directory architecture, compatible dependency installation via `npx expo install`, `.env.example` & `src/config/env.ts`, configurable defaults (`en-IN`, `ml`/`grams`/`ABV %`, configurable jurisdiction legal age, explicit conflict detection), design-token foundation (`src/theme/tokens.ts` with approved palette, light/dark themes, `Fredoka` + `Nunito Sans`), individual transparent asset placeholder specs (`assets/brand/ASSET_SPECIFICATIONS.md`, `src/theme/assets.ts`), ESLint/Prettier/Jest/RNTL setup, EAS config (`eas.json`), and complete documentation suite.
- **Phase 1: Brand design system and reusable components**
  - Register `Fredoka` and `Nunito Sans` font files, integrate approved individual transparent MIKO mascot & logo files, build accessible reusable UI primitives and bottom navigation shell.
- **Phase 2: Authentication and onboarding**
  - Splash, onboarding (product intro, configurable jurisdiction legal-age check, locale/unit preferences, privacy consent), Supabase Auth (sign up, sign in, password recovery, sign out) with SecureStore session persistence.
- **Phase 3: Database and beverage catalogue**
  - Supabase SQL migrations, RLS policies, provider abstraction layer, verified beverage catalogue import, Explore & Product Detail screens, custom beverages.
- **Phase 4: Consumption logging and calculation engine**
  - Pure decimal-safe calculation module (`ethanol_grams`, `alcohol_calories`) + exhaustive tests, Log a Drink flow, Drinking Sessions management.
- **Phase 5: Dashboard and insights**
  - Home dashboard, daily/weekly/monthly Insights, beverage-category trends, period comparisons, educational awareness content (non-judgmental, zero safe-limit claims).
- **Phase 6: Offline support and notifications**
  - SQLite offline drafts, persistent sync queue, retry/duplicate prevention, explicit conflict detection for simultaneous edits, preserved audit trail, notification preferences and scheduling.
- **Phase 7: Security, testing and quality assurance**
  - End-to-end RLS verification, accessibility & contrast audit, device/simulator verification on iOS and Android, test coverage hardening.
- **Phase 8: Production builds and release preparation**
  - EAS Build profiles, store metadata, production environment verification, release checklist.
