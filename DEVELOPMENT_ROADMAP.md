# MIKO — Development Roadmap

Work proceeds strictly sequentially. Each phase must be tested, documented, and approved before starting the next.

- **Phase 0: Repository inspection and project foundation** _(Approved & Committed: `e63a829`)_
  - Git initialization, Expo + React Native + strict TypeScript, Expo Router, directory architecture, compatible dependencies, `.env.example`, configurable defaults, design-token baseline, ESLint/Prettier/Jest/RNTL, EAS config, documentation suite.
- **Phase 1: Brand design system and reusable components** _(Approved & Committed: `9c50659`)_
  - Switched local runtime to Node `v24.24.0` LTS; built semantic design tokens, Warm Ivory / Espresso themes, Fredoka & Nunito Sans splash-gated font loading, 25 reusable components, and `DesignSystemShowcase`.
- **Phase 2: Authentication and onboarding** _(Current — Complete, awaiting review & approval)_
  - Configurable versioned jurisdiction policy & eligibility resolver (`src/domain/jurisdiction/`) anchored on India with state-level rules and production legal-review enforcement.
  - Real `@supabase/supabase-js` integration with chunk-safe `expo-secure-store` session persistence, `miko://` deep-link handling, Zod form validation, and non-crashing missing-`.env` configuration notice.
  - Friendly onboarding journey (Welcome, 3 intro slides, Eligibility, Preferences, Privacy & separate optional Consents) persisted per user in `expo-sqlite`.
  - Explicit access-gate routing (`evaluateAccessGate`) protecting `app/(protected)/` from unauthenticated, unverified, incomplete, ineligible, or non-consented access.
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
