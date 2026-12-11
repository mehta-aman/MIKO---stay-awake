# MIKO — Data Sources & Product Integrity

> **Status:** Provider abstraction architecture defined; source licensing review and ingestion adapters scheduled for Phase 3 (`src/services/catalogProvider/`).

## Verification Statuses

Every imported or submitted beverage record must carry explicit source attribution and one of the following statuses:

- `verified`
- `manufacturer_supplied`
- `community_submitted`
- `unverified`
- `archived`

## Integrity Principles

1. **Never fabricate** missing ABV, ingredients, serving sizes, or nutrition values.
2. **Investigate licensing and terms** of any external product database before import.
3. **Provider abstraction:** Isolate external product data providers behind a TypeScript interface so sources can be swapped or combined without rewriting application features.
4. **User submissions:** Allow users to submit missing products or create personal custom beverages (`user_custom_beverages`), without automatically marking user submissions as `verified`.
5. **Clear UI labeling:** Always distinguish verified information, estimated values, and missing information.
