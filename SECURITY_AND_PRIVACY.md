# MIKO — Security and Privacy

## Key Principles

1. **No Secrets in Source Code:** Only public client keys (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) are read via `src/config/env.ts` and documented in `.env.example`. Service-role keys must never enter the mobile codebase or bundle.
2. **Encrypted Session Storage:** Supabase Auth session persistence uses `expo-secure-store` (iOS Keychain / Android Keystore) rather than plaintext storage.
3. **Database Isolation (RLS):** All private consumption, session, profile, preference, consent, and audit tables will enforce PostgreSQL Row Level Security (`auth.uid() = user_id`).
4. **Public vs. Private Separation:** Public product catalogue tables are logically separated from private user consumption records.
5. **Configurable Legal-Age & Consent Controls (Phase 2+):** Onboarding captures jurisdiction-specific legal-age eligibility (never assuming a single global legal age) and explicit privacy consent (`user_consents`), and Profile & Settings provides data export and account deletion workflows.
6. **Data Integrity & Auditability:** Simultaneous edit conflicts are surfaced explicitly rather than silently overwritten, and important record changes are logged in `data_change_logs`.
7. **Local Storage Security:** Offline drafts and sync queues in `expo-sqlite` are scoped cleanly and cleared on sign-out / account deletion.
