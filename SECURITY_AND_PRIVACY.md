# MIKO — Security and Privacy

## Key Principles

1. **No Secrets in Source Code:** Only public client keys (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) are read via `src/config/env.ts`. Service-role keys never enter the mobile bundle.
2. **Encrypted Session Storage (`src/services/supabase/secureStorage.ts`):** Native iOS/Android builds persist auth sessions in encrypted `expo-secure-store` with chunking and full cleanup on sign-out.
3. **Authoritative Eligibility Evaluation (`202612110004_authoritative_eligibility_rpc.sql`, `eligibilityService.ts`):**
   - `evaluate_and_record_eligibility` (`SECURITY DEFINER`) reads `jurisdiction_policy_versions` on the server, ignores client approval flags, fails closed whenever `legal_review_status <> 'approved'`, writes `jurisdiction_eligibility`, and logs `'eligibility_check'` to `data_change_logs`.
4. **Consumption RLS & Ownership Isolation (`202612110005_consumption_logging.sql`):**
   - RLS enabled on `consumption_sessions` and `consumption_entries`.
   - Every `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policy requires `auth.uid() = user_id AND public.is_eligible_authenticated_user()`.
   - Composite foreign key `FOREIGN KEY (session_id, user_id) REFERENCES consumption_sessions (id, user_id)` + RLS `WITH CHECK` prevents attaching entries to another user's session.
   - `consumption_session_totals` uses `WITH (security_invoker = true)` so caller RLS is preserved.
   - Local SQLite consumption storage (`consumptionStorage.ts`) scopes every query strictly by `user_id` so sign-out/account switching never exposes prior user records.
   - Phase 5 bounded insights RPCs (`202612110006_dashboard_insights_rpc.sql`) use `SECURITY INVOKER` and enforce `auth.uid() = user_id AND public.is_eligible_authenticated_user()`.
5. **Catalogue & Consent Protection (`202612110003_rls_policies.sql`):**
   - Users cannot publish/modify official catalogue tables or source/verification metadata.
   - `consent_records` and `data_change_logs` are append-only (`prevent_row_mutation()`).
6. **Verification Scope:** All Phase 3–5 migrations and RLS rules have been verified structurally via unit/static tests; live execution against a PostgreSQL/Supabase instance with distinct user JWTs remains required prior to production launch.
