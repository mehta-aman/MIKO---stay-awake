# Changelog

## [Unreleased]

### Phase 2 — Authentication & Onboarding

- Committed Phase 1 (`feat: implement MIKO design system and components - phase 1`, `9c50659`).
- Implemented configurable, versioned jurisdiction policy & eligibility resolver (`src/domain/jurisdiction/policies.ts`, `src/domain/jurisdiction/resolver.ts`) with India state/UT rules, `pending_legal_review` production guard, and strict rejection of underage, prohibited, or unverified jurisdictions.
- Implemented real Supabase Auth integration (`src/services/supabase/client.ts`, `authService.ts`, `deepLinks.ts`, `secureStorage.ts`) with chunked `expo-secure-store` persistence, `miko://` callback/recovery deep linking, Zod validation (`src/domain/validation/auth.ts`), and safe missing-`.env` handling (`SupabaseConfigBanner`).
- Implemented local per-user onboarding persistence in `expo-sqlite` (`src/storage/onboardingStorage.ts`), Zustand session & onboarding store (`src/state/useAppSessionStore.ts`), and explicit routing gate enforcement (`src/domain/routing/accessGate.ts`).
- Built Splash (`app/index.tsx`), Auth screens (`app/(auth)/sign-in`, `sign-up`, `verify-email`, `forgot-password`, `reset-password`), Onboarding screens (`app/onboarding/index`, `slides`, `eligibility`, `preferences`, `consent`), Protected Phase 2 shell (`app/(protected)/_layout.tsx`, `home.tsx`), and dev showcase route (`app/design-system.tsx`).
- Added Phase 2 unit and UI tests (`__tests__/phase2-auth-onboarding.test.tsx`) and updated documentation (`README.md`, `PROJECT_BLUEPRINT.md`, `ARCHITECTURE.md`, `SECURITY_AND_PRIVACY.md`, `DEVELOPMENT_ROADMAP.md`, `CHANGELOG.md`).

### Phase 1 — Brand Design System & Reusable Components

- Switched local Node.js runtime to `v24.24.0` LTS and committed Phase 0 (`chore: establish MIKO Expo foundation - phase 0`, `e63a829`).
- Implemented Fredoka & Nunito Sans splash-gated font loading, semantic light/dark themes, 25 reusable UI components, and temporary showcase screen.

### Phase 0 — Project Foundation

- Initialized Git, Expo, React Native, strict TypeScript, Expo Router, core dependencies, `.env.example`, configurable defaults, EAS config, and initial docs.
