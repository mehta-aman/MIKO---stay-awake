# MIKO — Project Blueprint

## Product Identity

- **Name:** MIKO
- **Tagline:** Stay aware. Stay ahead.
- **Purpose:** Personal alcohol awareness and consumption tracking application.
- **Platforms:** Genuine React Native mobile application prioritizing iPhone usability while maintaining Android compatibility.
- **Provisional Identifiers & Scheme:** `com.miko.stayaware` (iOS & Android), URL scheme `miko`.
- **Default Locale & Units (Configurable):** `en-IN`; beverage volume in `ml`, pure alcohol in `grams`, concentration in `ABV percentage`.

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

- **Jurisdiction-specific age eligibility:** Kept configurable per region/sub-region (`src/config/defaults.ts` and Onboarding Phase 2); never assumes a single legal drinking age applies everywhere.
- **Synchronization conflict handling:** Explicit conflict detection for simultaneous edits to consumption records; never silently overwrite conflicting user data.
- **Audit trail:** Preserve `data_change_logs` for important record modifications, deletions, exports, and account lifecycle events.

## Primary Navigation & Planned Screens

- **Primary Bottom Destinations (Phase 1+):** Home, Explore, Log (prominent), Insights, Profile & Settings.
- **Supporting Flows:** Splash, Onboarding (eligibility, region/units, privacy consent), Authentication, Product/Brand Details, Drinking Sessions.
