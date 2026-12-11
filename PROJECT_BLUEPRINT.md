# MIKO — Project Blueprint

## Product Identity

- **Name:** MIKO
- **Tagline:** Stay aware. Stay ahead.
- **Purpose:** Personal alcohol awareness and consumption tracking application.
- **Platforms:** Genuine React Native mobile application prioritizing iPhone usability while maintaining Android compatibility.
- **Provisional Identifiers & Scheme:** `com.miko.stayaware` (iOS & Android), URL scheme `miko`.
- **Initial Launch Market:** India (`en-IN` default locale; configurable for international expansion).
- **Default Units (Configurable):** Beverage volume in `ml`, pure alcohol in `grams`, concentration in `ABV percentage`.

## Non-Negotiable Product Principles

1. Genuine React Native app (not a web wrapper).
2. iPhone-first UX with full Android compatibility.
3. Strict TypeScript throughout.
4. Reusable, maintainable components.
5. Separately tested pure alcohol calculation module.
6. Private user consumption records isolated via PostgreSQL Row Level Security (RLS).
7. Clear distinction between verified, estimated, and missing information.
8. Never communicate safe alcohol quantities or risk-free consumption.
9. Never make medical diagnoses or predict liver damage.
10. Preserve the approved MIKO visual identity (`#29251F`, `#F5F0E6`, `#BD8058`, `#B8A68B`, `#788477`, `#FFFFFF`), typography (`Fredoka` + `Nunito Sans`), and meerkat mascot consistently.
11. Never fabricate product information or nutrition values.
12. Complete, test, and obtain approval for each milestone before starting the next.

## Key Domain Decisions

- **Jurisdiction-specific age eligibility (`src/domain/jurisdiction/`):** Versioned, configurable country and state/territory policy registry (`DEFAULT_JURISDICTION_POLICY_REGISTRY`) stored separately from UI. Never assumes one universal drinking age for India; distinguishes `minimum_age`, `prohibited`, and `unsupported` rules; requires formal `legalReviewStatus: 'approved'` before production enforcement; never collects unnecessary identity documents.
- **Authentication & Onboarding Gates (`src/domain/routing/accessGate.ts`):** Explicit state machine covering `loading`, `unauthenticated`, `password_recovery`, `email_unverified`, `onboarding_incomplete`, `eligibility_pending`, `eligibility_failed`, `consent_pending`, and `fully_onboarded`.
- **Synchronization conflict handling:** Explicit conflict detection for simultaneous edits to consumption records; never silently overwrite conflicting user data.
- **Audit trail:** Preserve `data_change_logs` for important record modifications, deletions, exports, and account lifecycle events.
- **Dashboard & Insights principles (`src/domain/insights/`, `app/(protected)/home.tsx`, `app/(protected)/insights.tsx`):** Descriptive, calm, non-judgmental presentation; clearly separates local unsynced records from cloud-synced records; excludes missing-ABV entries from ethanol/calorie totals with transparent banners; never displays safe drinking allowances, green health indicators, or drinking streaks.
