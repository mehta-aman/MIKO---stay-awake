# MIKO — Data Sources & Product Integrity

> **Status:** Provider abstraction (`src/services/catalogProvider/`), provenance tables (`beverage_data_sources`, `beverage_verifications`), and Open Food Facts staging adapter implemented in Phase 3. No unreviewed external datasets have been imported for production.

## Verification & Publication Rules

- **Verification Statuses:** `verified`, `manufacturer_supplied`, `community_submitted`, `unverified`, `archived`.
- **Publication Statuses:** `draft`, `published`, `rejected`, `archived`.
- **Public Catalogue Gate:** Both PostgreSQL RLS (`202612110003_rls_policies.sql`) and application filters (`isPubliclySearchableBeverage`) enforce `publication_status = 'published'` AND `verification_status IN ('verified', 'manufacturer_supplied')`. Draft, rejected, community-submitted, unverified, and archived records never appear in public catalogue queries.

## Field-Level Availability Distinctions

Every beverage record explicitly distinguishes field provenance using `FieldAvailabilityStatus`:

- `verified` — confirmed from a reviewed, reliable source.
- `awaiting_verification` — imported or submitted into staging, not yet verified.
- `not_supplied_by_manufacturer` — manufacturer does not provide the field (e.g., nutrition facts or full ingredients).
- `unknown` — no reliable source exists; left explicitly `null` / unknown rather than fabricated.

## Candidate Data-Source Architecture

| Source Type                           | `source_type`               | Governance & Licensing Requirements                                                                                                                                                                                                                     |
| ------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Official manufacturer labels / sheets | `official_manufacturer`     | Retain product label/sheet reference, retrieval date, and market country.                                                                                                                                                                               |
| Open Food Facts                       | `open_food_facts`           | Subject to Open Database License (**ODbL v1.0**) attribution and terms review (`terms_reviewed = true`, `permitted_for_production = true`) before production use. `mapOpenFoodFactsToStagingDraft()` stages imports strictly as `draft` / `unverified`. |
| Manually verified entries             | `manual_verified`           | Requires documented evidence reference in `beverage_verifications`.                                                                                                                                                                                     |
| Moderated user corrections            | `user_submission_moderated` | Submitted to `beverage_submissions` (`moderation_status = 'pending_review'`); never treated as official published data without server moderation.                                                                                                       |

## Development Fixtures

When remote Supabase credentials are not configured in non-production environments, `resolveCatalogProvider()` falls back to `createDevFixtureCatalogProvider()`, which marks every record `isDevelopmentFixture: true` and renders an explicit UI banner in Explore and Detail screens. Development fixtures are never permitted when `EXPO_PUBLIC_APP_ENV=production`.
