# MIKO — Security and Privacy

## Key Principles

1. **No Secrets in Source Code:** Only public client keys (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) are read via `src/config/env.ts` and documented in `.env.example`. Service-role keys must never enter the mobile codebase or bundle. Missing `.env` values fail safely without fabricating sessions.
2. **Encrypted Session Storage (`src/services/supabase/secureStorage.ts`):** Supabase Auth tokens are persisted via `expo-secure-store` (iOS Keychain / Android Keystore) with automatic chunking below the 2048-byte limit and full chunk cleanup on sign-out.
3. **Sensitive Data Handling:** Passwords, access tokens, refresh tokens, and auth codes are never logged to console or diagnostic output.
4. **Explicit Client & Server Access Gates:**
   - Client routing (`evaluateAccessGate` + `app/(protected)/_layout.tsx`) enforces authentication, email verification, jurisdiction age eligibility, and explicit privacy consent (`CURRENT_PRIVACY_POLICY_VERSION` + timestamp) before granting protected access.
   - Stored onboarding flags cannot bypass eligibility or consent validation.
   - Server-side PostgreSQL Row Level Security (`auth.uid() = user_id`) will enforce authoritative backend isolation in Phase 3.
5. **Jurisdiction Policy Governance (`src/domain/jurisdiction/`):**
   - Draft Indian state/UT policies are marked `legalReviewStatus: 'pending_legal_review'`.
   - `resolveJurisdictionEligibility` blocks production eligibility unless `legalReviewStatus === 'approved'` and never assumes eligibility for unverified, unsupported, or prohibited regions.
   - Onboarding collects only Date of Birth, Country, and State/Jurisdiction—never identity documents.
6. **Separate Consent Capture (`app/onboarding/consent.tsx`):**
   - Required privacy consent is captured explicitly with policy version and ISO timestamp.
   - Optional awareness reminders and optional product updates/marketing have separate consent toggles.
7. **Data Integrity & Auditability (Phases 3–6):** Simultaneous edit conflicts will use explicit conflict detection rather than silent overwrites, and important record changes will be logged in `data_change_logs`.
