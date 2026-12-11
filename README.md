# MIKO — Stay aware. Stay ahead.

MIKO is a React Native mobile-first alcohol awareness and personal consumption tracking application built with Expo and TypeScript for iOS (primary) and Android.

> **Important scope notice:** MIKO helps users understand, record, and review their alcohol consumption. It is not a medical diagnostic tool and never communicates safe drinking quantities, liver-safe limits, or fitness to drive.

## Current Status

- **Completed:**
  - Phase 0: Expo + TypeScript foundation (`e63a829`)
  - Phase 1: Brand design system & reusable components (`9c50659`)
  - Phase 2: Supabase authentication, SecureStore session handling, configurable jurisdiction eligibility, onboarding flow, and protected access gates (`4b9fc24`)
  - Phase 3: Supabase PostgreSQL migrations + RLS policies, decimal-safe alcohol calculation engine, beverage catalogue provider layer, Explore & Beverage Detail screens (`16019e3`)
  - Phase 4: Authoritative eligibility RPC, consumption sessions & entries migrations + RLS, SQLite offline drafts & idempotent sync queue, Start Session, Add Beverage, Session Overview, Session History, and Entry Details screens (`7d90ea2`)
  - Phase 5: Personalized Home dashboard, Insights trends (`7d`/`30d`/`90d`/`custom`), weekday & beverage preferences, zero-baseline period comparisons, accessible charts + tables, sync metadata & bounded RPCs (`26a0dac`)
  - Phase 6: Brand asset integration guide, reduced-motion mascot, WCAG AA destructive confirmation contrast, safe back navigation helper (`navigateBackSafely`), `>= 44dp` touch targets, keyboard scroll dismissal, and iOS/Android platform config readiness
- **Approved Assets Pending:** Individual transparent MIKO logo/wordmark, 9 meerkat expression files in `assets/brand/`, and final opaque/adaptive icon artwork replacing Phase 0 template icons.

## Supabase Setup Requirements

1. Copy `.env.example` to `.env` and populate `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (never service-role keys).
2. Apply migrations in `supabase/migrations/` (`0001` through `0006`) to PostgreSQL.
3. Have legal counsel review `jurisdiction_policy_versions` (`2026.02-in-draft`) and publish an `approved` policy version before enabling production eligibility.
4. Register `miko://auth/callback` and `miko://auth/reset-password` in Supabase Auth URL configuration.

## Getting Started

```bash
npm install
npm run typecheck
npm run lint
npm run format:check
npm test
npx expo start --web --port 8082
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
