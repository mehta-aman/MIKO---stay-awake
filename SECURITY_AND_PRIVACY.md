# MIKO — Security and Privacy

## Key Principles

1. **No Secrets in Source Code:** Only public client keys (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) are read via `src/config/env.ts` and documented in `.env.example`. Service-role keys must never enter the mobile codebase or bundle. Missing or malformed `.env` values fail safely without fabricating sessions or catalogue connections.
2. **Encrypted Session Storage (`src/services/supabase/secureStorage.ts`):** Supabase Auth tokens are persisted via `expo-secure-store` (iOS Keychain / Android Keystore) with automatic chunking below 2048 bytes and complete cleanup on sign-out.
3. **Sensitive Data Handling:** Passwords, access tokens, refresh tokens, auth codes, and DOB values are never logged.
4. **PostgreSQL Row Level Security (`supabase/migrations/202612110003_rls_policies.sql`):**
   - **RLS enabled on all 13 tables.**
   - **Private user tables (`profiles`, `user_preferences`, `data_change_logs`, `beverage_submissions`):** Strict `auth.uid() = user_id` / `id` / `submitted_by_user_id` isolation.
   - **Eligibility integrity (`jurisdiction_eligibility`, `jurisdiction_policy_versions`):** Direct writes by `anon` and `authenticated` are revoked (`REVOKE ALL`). Users can only read their own eligibility record and cannot self-approve eligibility or alter policy versions. DOB and eligibility records are never exposed through catalogue queries.
   - **Immutable consent history (`consent_records`):** Append-only (`SELECT`, `INSERT` by owner; `UPDATE`/`DELETE` revoked and blocked by `prevent_row_mutation()` trigger) preserving full policy/consent history.
   - **Official catalogue tables (`beverage_categories`, `beverage_brands`, `beverage_data_sources`, `beverages`, `beverage_verifications`, `beverage_nutrition`):** Read-only (`SELECT`) for verified eligible users (`public.is_eligible_authenticated_user()`); `beverages` further requires `publication_status = 'published' AND verification_status IN ('verified', 'manufacturer_supplied')`. All client writes (`INSERT`/`UPDATE`/`DELETE`) are revoked.
   - **Verification note:** Static migration checks were run in Phase 3 (`__tests__/phase3-database-catalogue.test.tsx`); live execution against PostgreSQL/Supabase is required before production deployment to confirm runtime RLS enforcement.
5. **Client Access Gates:** `evaluateAccessGate` and `app/(protected)/_layout.tsx` enforce auth, email verification, jurisdiction eligibility, and explicit privacy consent (`2026.02-v1`) on the client alongside server RLS.
6. **Jurisdiction Policy Governance:** Draft India rules (`2026.02-in-draft`) remain `pending_legal_review` and block production eligibility until legal review sets `legalReviewStatus = 'approved'`.
