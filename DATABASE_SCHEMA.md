# MIKO — Database Schema Specification

> **Status:** Phase 3 SQL migrations authored under `supabase/migrations/`. Static structural checks passed; live PostgreSQL/Supabase execution and runtime RLS tests remain pending until a Supabase instance is connected.

## Migrations

1. [202612110001_user_account_and_eligibility.sql](./supabase/migrations/202612110001_user_account_and_eligibility.sql) — User accounts, preferences, versioned jurisdiction policies, eligibility checks, immutable consent ledger, and audit log.
2. [202612110002_beverage_catalogue.sql](./supabase/migrations/202612110002_beverage_catalogue.sql) — Beverage categories, brands, data sources, products, verifications, nutrition, user correction submissions, search indexes, and PostgreSQL `NUMERIC` alcohol calculation helpers.
3. [202612110003_rls_policies.sql](./supabase/migrations/202612110003_rls_policies.sql) — Enables Row Level Security on all 13 tables, revokes unsafe default privileges, defines `public.is_eligible_authenticated_user()`, and applies least-privilege access policies.

## Tables & Purpose

### User & Account Domain (Strictly Private, Owner-Only RLS)

| Table                          | Purpose                                                                                                                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `profiles`                     | Minimal user profile metadata (`id` FK to `auth.users`, optional `display_name`, `locale`).                                                                                                                              |
| `user_preferences`             | Configurable user locale (`en-IN`), volume unit (`ml`/`fl_oz`), pure alcohol unit (`grams`/`oz`), concentration unit, and theme mode.                                                                                    |
| `jurisdiction_policy_versions` | Versioned legal-age policy definitions (`policy_version`, `legal_review_status`, `policy_rules`). Read-only to authenticated users; writable only by `service_role`.                                                     |
| `jurisdiction_eligibility`     | User DOB, country/state, `policy_version`, `eligibility_status`, and `is_eligible`. Direct writes by `anon`/`authenticated` are revoked so users cannot self-approve eligibility or alter policy versions.               |
| `consent_records`              | Append-only historical ledger of `privacy_policy`, `awareness_reminders`, and `product_updates` consents with `policy_version` and `recorded_at`. Protected by `prevent_row_mutation()` trigger against updates/deletes. |
| `data_change_logs`             | Immutable audit trail for account, eligibility, consent, and export lifecycle events.                                                                                                                                    |

### Beverage Catalogue Domain (Published & Verified Access for Eligible Users)

| Table                    | Purpose                                                                                                                                                                                                                                                                                   |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `beverage_categories`    | Normalized beverage categories (`beer`, `wine`, `spirits`, `whisky`, `vodka`, `rum`, `gin`, `tequila`, `brandy`, `liqueurs`, `cider`, `ready-to-drink`, `other`) with `parent_category_slug`.                                                                                             |
| `beverage_brands`        | Normalized manufacturers/brands with unique names/slugs and optional country/website.                                                                                                                                                                                                     |
| `beverage_data_sources`  | Provenance registry capturing source type, license name/URL, attribution text, `terms_reviewed`, and `permitted_for_production`.                                                                                                                                                          |
| `beverages`              | Individual products/variants with `NUMERIC(5,2)` ABV, `NUMERIC(10,2)` serving volume, explicit field availability statuses (`unknown`, `not_supplied_by_manufacturer`, `awaiting_verification`, `verified`), `publication_status`, `verification_status`, and GIN full-text search index. |
| `beverage_verifications` | Audit history of product verification decisions and evidence references.                                                                                                                                                                                                                  |
| `beverage_nutrition`     | Verified or explicitly marked product nutrition facts (`total_calories_kcal`, macros), strictly separated from alcohol-derived calorie estimates.                                                                                                                                         |
| `beverage_submissions`   | Moderated user correction/addition submissions (`pending_review` / `approved` / `rejected`), isolated per submitter and never treated as published official data directly.                                                                                                                |

### Future Consumption Domain (Scheduled for Phases 4–5)

- `drinking_sessions`, `consumption_entries`, `user_custom_beverages`, `daily_summaries`, `notification_preferences`.
