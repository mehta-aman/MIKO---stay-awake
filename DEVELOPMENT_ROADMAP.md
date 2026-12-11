# MIKO — Development Roadmap

Work proceeds strictly sequentially. Each phase must be tested, documented, and approved before starting the next.

- **Phase 0: Repository inspection and project foundation** _(Approved & Committed: `e63a829`)_
  - Git initialization, Expo + React Native + strict TypeScript, Expo Router, directory architecture, compatible dependencies, `.env.example`, configurable defaults (`en-IN`, `ml`/`grams`/`ABV %`), design-token baseline, ESLint/Prettier/Jest/RNTL, EAS config, documentation suite.
- **Phase 1: Brand design system and reusable components** _(Current — Complete, awaiting review & approval)_
  - Switched local runtime to Node `v24.24.0` LTS.
  - Installed `expo-font`, `expo-splash-screen`, `expo-asset`, `@expo-google-fonts/fredoka`, `@expo-google-fonts/nunito-sans`, `@expo/vector-icons`.
  - Built complete semantic design system (`src/theme/tokens.ts`, `ThemeProvider.tsx`, `fonts.ts`, `assets.ts`) with Warm Ivory light mode (default) and warm Espresso dark mode.
  - Built 25 reusable components across Typography, Buttons, Containers, Inputs, Feedback, Navigation, and Brand (`MikoWordmark`, `MikoMascot` with 9 expression slots).
  - Built temporary `DesignSystemShowcase` verification screen and comprehensive component tests.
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
