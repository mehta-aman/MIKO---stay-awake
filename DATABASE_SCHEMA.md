# MIKO — Database Schema Specification

> **Status:** Planned for Phase 3 (`supabase/migrations/`). No migrations or remote connections are required or applied in Phase 0.

## Design Rules

- UUID primary keys (`uuid`) across entities.
- Logical separation between public product catalogue tables and private user consumption records.
- Strict PostgreSQL Row Level Security (RLS) on all private user tables (`auth.uid() = user_id`).
- Optimistic concurrency / revision timestamps and version metadata to support **explicit conflict detection** on simultaneous edits to consumption records.
- Consumption entries persist volume and ABV snapshots alongside calculation version metadata so historical records remain immutable if catalogue entries change.
- Important record changes are preserved in `data_change_logs`.

## Planned Entities

### Public Product Catalogue Domain

- `beverage_categories` — Beer, Wine, Whisky, Vodka, Rum, Gin, Tequila, Brandy, Liqueurs, Ready-to-drink, Other.
- `beverage_brands` — Brand metadata and attribution.
- `beverage_sources` — Source provenance, licensing metadata, and attribution URLs.
- `beverages` — Catalogue products linked to category, brand, source, and verification status (`verified`, `manufacturer_supplied`, `community_submitted`, `unverified`, `archived`).
- `beverage_nutrition` — Verified or explicitly marked nutrition records linked to `beverages`.

### Private User Domain (RLS Protected)

- `profiles` — User profile metadata, configurable jurisdiction code, and legal-age eligibility confirmation status.
- `user_preferences` — Locale (default `en-IN`), configurable measurement unit preferences (`ml`/`fl_oz`, `grams`/`oz`, `abv_percentage`), theme preference.
- `user_consents` — Timestamped privacy and policy consent records.
- `notification_preferences` — User-configured reminder and awareness notification settings.
- `user_custom_beverages` — Private custom beverages created by the user.
- `drinking_sessions` — Occasions grouping individual consumption entries.
- `consumption_entries` — Individual drink logs with volume (ml), ABV snapshot, ethanol grams, estimated alcohol calories, calculation version, revision metadata for conflict detection, and sync idempotency keys.
- `daily_summaries` — Aggregated daily totals (pure alcohol grams, drink count, occasion count).
- `data_change_logs` — Preserved audit trail for record creations, edits, conflict resolutions, deletions, exports, and account lifecycle events.
