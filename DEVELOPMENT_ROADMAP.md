# MIKO — Development Roadmap

Work proceeds strictly sequentially. Each phase must be tested, documented, and approved before starting the next.

- **Phase 0: Repository inspection and project foundation** _(Approved & Committed: `e63a829`)_
- **Phase 1: Brand design system and reusable components** _(Approved & Committed: `9c50659`)_
- **Phase 2: Authentication and onboarding** _(Approved & Committed: `4b9fc24`)_
- **Phase 3: Database and beverage catalogue** _(Current — Complete, awaiting review & approval)_
  - Versioned PostgreSQL migrations (`202612110001`–`202612110003`) covering user/eligibility/consent tables, normalized 3-level beverage catalogue, provenance, verifications, nutrition, and `NUMERIC` alcohol math helpers.
  - Comprehensive RLS policies enabled on all 13 tables enforcing strict user isolation, non-self-approvable eligibility, immutable consent history, and published+verified catalogue filtering.
  - Decimal-safe `BigInt` alcohol calculation engine (`src/domain/calculations/`) + exhaustive edge-case tests.
  - Catalogue provider abstraction (`src/services/catalogProvider/`), Supabase PostgreSQL provider, Open Food Facts ODbL staging mapper, isolated development fixtures, TanStack Query hooks, and Explore + Beverage Detail screens.
  - Static migration validation & unit/UI tests; live PostgreSQL/Supabase RLS execution pending project credentials.
- **Phase 4: Consumption logging and calculation engine**
  - Consumption entry & drinking session SQL migrations + RLS, Log a Drink UI, custom beverages, session management.
- **Phase 5: Dashboard and insights**
  - Home dashboard, daily/weekly/monthly Insights, beverage-category trends, period comparisons, educational awareness content.
- **Phase 6: Offline support and notifications**
  - SQLite offline drafts, persistent sync queue, retry/duplicate prevention, explicit conflict detection for simultaneous edits, notification preferences.
- **Phase 7: Security, testing and quality assurance**
  - Live PostgreSQL/Supabase RLS verification, accessibility & contrast audit, device/simulator verification on iOS and Android.
- **Phase 8: Production builds and release preparation**
  - EAS Build profiles, store metadata, production environment verification, release checklist.
