-- MIKO Migration 0002: Beverage catalogue, data sources, verifications, nutrition, and decimal-safe alcohol math.

-- Decimal-safe alcohol calculation helper using PostgreSQL exact NUMERIC arithmetic (no premature rounding).
CREATE OR REPLACE FUNCTION public.calculate_ethanol_grams(volume_ml numeric, abv_percentage numeric)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT CASE
    WHEN volume_ml < 0 OR abv_percentage < 0 OR abv_percentage > 100 THEN NULL
    ELSE volume_ml * (abv_percentage / 100.0) * 0.789
  END;
$$;

CREATE OR REPLACE FUNCTION public.calculate_alcohol_calories(ethanol_grams numeric)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT CASE
    WHEN ethanol_grams < 0 THEN NULL
    ELSE ethanol_grams * 7.0
  END;
$$;

-- 1. Beverage categories (supports primary groups & specific beverage styles).
CREATE TABLE public.beverage_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL UNIQUE,
  parent_category_slug text REFERENCES public.beverage_categories (slug) ON UPDATE CASCADE,
  display_order integer NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_beverage_categories_active_order
  ON public.beverage_categories (is_active, display_order);

CREATE TRIGGER trg_beverage_categories_updated_at
  BEFORE UPDATE ON public.beverage_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.beverage_categories (slug, name, parent_category_slug, display_order)
VALUES
  ('beer', 'Beer', NULL, 10),
  ('wine', 'Wine', NULL, 20),
  ('spirits', 'Spirits', NULL, 30),
  ('whisky', 'Whisky', 'spirits', 31),
  ('vodka', 'Vodka', 'spirits', 32),
  ('rum', 'Rum', 'spirits', 33),
  ('gin', 'Gin', 'spirits', 34),
  ('tequila', 'Tequila', 'spirits', 35),
  ('brandy', 'Brandy', 'spirits', 36),
  ('liqueurs', 'Liqueurs', 'spirits', 37),
  ('cider', 'Cider', NULL, 40),
  ('ready-to-drink', 'Ready-to-drink', NULL, 50),
  ('other', 'Other', NULL, 90)
ON CONFLICT (slug) DO NOTHING;

-- 2. Beverage brands / manufacturers.
CREATE TABLE public.beverage_brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL,
  country_of_origin text CHECK (country_of_origin IS NULL OR char_length(country_of_origin) = 2),
  website_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_beverage_brands_name UNIQUE (name)
);

CREATE INDEX idx_beverage_brands_name ON public.beverage_brands (lower(name));

CREATE TRIGGER trg_beverage_brands_updated_at
  BEFORE UPDATE ON public.beverage_brands
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Beverage data sources & licensing provenance.
CREATE TABLE public.beverage_data_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_code text NOT NULL UNIQUE CHECK (source_code ~ '^[a-z0-9_-]+$'),
  source_name text NOT NULL,
  source_type text NOT NULL CHECK (
    source_type IN (
      'official_manufacturer',
      'open_food_facts',
      'manual_verified',
      'user_submission_moderated'
    )
  ),
  license_name text NOT NULL,
  license_url text,
  attribution_text text NOT NULL,
  terms_reviewed boolean NOT NULL DEFAULT false,
  permitted_for_production boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_beverage_data_sources_updated_at
  BEFORE UPDATE ON public.beverage_data_sources
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Individual beverage products / variants.
CREATE TABLE public.beverages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id uuid NOT NULL REFERENCES public.beverage_brands (id) ON DELETE RESTRICT,
  category_id uuid NOT NULL REFERENCES public.beverage_categories (id) ON DELETE RESTRICT,
  source_id uuid NOT NULL REFERENCES public.beverage_data_sources (id) ON DELETE RESTRICT,
  external_source_id text,
  product_name text NOT NULL,
  variant_name text,
  market_country_code text NOT NULL DEFAULT 'IN' CHECK (char_length(market_country_code) = 2),
  abv_percentage numeric(5, 2) CHECK (abv_percentage IS NULL OR (abv_percentage >= 0 AND abv_percentage <= 100)),
  abv_field_status text NOT NULL DEFAULT 'unknown' CHECK (
    abv_field_status IN ('unknown', 'not_supplied_by_manufacturer', 'awaiting_verification', 'verified')
  ),
  serving_volume_ml numeric(10, 2) CHECK (serving_volume_ml IS NULL OR serving_volume_ml >= 0),
  serving_label text,
  ingredients_text text,
  ingredients_field_status text NOT NULL DEFAULT 'unknown' CHECK (
    ingredients_field_status IN ('unknown', 'not_supplied_by_manufacturer', 'awaiting_verification', 'verified')
  ),
  image_url text,
  publication_status text NOT NULL DEFAULT 'draft' CHECK (
    publication_status IN ('draft', 'published', 'rejected', 'archived')
  ),
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('verified', 'manufacturer_supplied', 'community_submitted', 'unverified', 'archived')
  ),
  source_retrieved_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  last_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_beverages_identity UNIQUE (brand_id, category_id, product_name, variant_name, market_country_code),
  CONSTRAINT chk_published_requires_verified_source CHECK (
    publication_status <> 'published' OR verification_status IN ('verified', 'manufacturer_supplied')
  ),
  CONSTRAINT chk_abv_status_consistency CHECK (
    (abv_field_status = 'verified' AND abv_percentage IS NOT NULL) OR
    (abv_field_status <> 'verified')
  )
);

CREATE INDEX idx_beverages_public_lookup
  ON public.beverages (publication_status, verification_status, category_id, brand_id);

CREATE INDEX idx_beverages_market_name
  ON public.beverages (market_country_code, lower(product_name));

CREATE INDEX idx_beverages_search_fts
  ON public.beverages USING gin (
    to_tsvector('simple', coalesce(product_name, '') || ' ' || coalesce(variant_name, ''))
  );

CREATE TRIGGER trg_beverages_updated_at
  BEFORE UPDATE ON public.beverages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Beverage verification audit history.
CREATE TABLE public.beverage_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  beverage_id uuid NOT NULL REFERENCES public.beverages (id) ON DELETE CASCADE,
  source_id uuid NOT NULL REFERENCES public.beverage_data_sources (id) ON DELETE RESTRICT,
  status text NOT NULL CHECK (
    status IN ('verified', 'manufacturer_supplied', 'community_submitted', 'unverified', 'rejected', 'archived')
  ),
  evidence_reference text,
  notes text,
  verified_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_beverage_verifications_beverage
  ON public.beverage_verifications (beverage_id, verified_at DESC);

-- 6. Verified / manufacturer-supplied nutrition (strictly separated from alcohol-derived calorie estimates).
CREATE TABLE public.beverage_nutrition (
  beverage_id uuid PRIMARY KEY REFERENCES public.beverages (id) ON DELETE CASCADE,
  nutrition_status text NOT NULL DEFAULT 'unknown' CHECK (
    nutrition_status IN ('unknown', 'not_supplied_by_manufacturer', 'awaiting_verification', 'verified')
  ),
  basis_volume_ml numeric(10, 2) CHECK (basis_volume_ml IS NULL OR basis_volume_ml > 0),
  total_calories_kcal numeric(10, 2) CHECK (total_calories_kcal IS NULL OR total_calories_kcal >= 0),
  carbohydrates_g numeric(10, 2) CHECK (carbohydrates_g IS NULL OR carbohydrates_g >= 0),
  sugars_g numeric(10, 2) CHECK (sugars_g IS NULL OR sugars_g >= 0),
  protein_g numeric(10, 2) CHECK (protein_g IS NULL OR protein_g >= 0),
  fat_g numeric(10, 2) CHECK (fat_g IS NULL OR fat_g >= 0),
  source_id uuid REFERENCES public.beverage_data_sources (id) ON DELETE RESTRICT,
  last_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_beverage_nutrition_updated_at
  BEFORE UPDATE ON public.beverage_nutrition
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 7. Moderated user-submitted product corrections (never treated as published official data directly).
CREATE TABLE public.beverage_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submitted_by_user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  target_beverage_id uuid REFERENCES public.beverages (id) ON DELETE SET NULL,
  proposed_brand_name text NOT NULL,
  proposed_product_name text NOT NULL,
  proposed_category_slug text REFERENCES public.beverage_categories (slug) ON DELETE RESTRICT,
  proposed_abv_percentage numeric(5, 2) CHECK (proposed_abv_percentage IS NULL OR (proposed_abv_percentage >= 0 AND proposed_abv_percentage <= 100)),
  proposed_volume_ml numeric(10, 2) CHECK (proposed_volume_ml IS NULL OR proposed_volume_ml >= 0),
  source_notes text NOT NULL,
  moderation_status text NOT NULL DEFAULT 'pending_review' CHECK (
    moderation_status IN ('pending_review', 'approved', 'rejected')
  ),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_beverage_submissions_user
  ON public.beverage_submissions (submitted_by_user_id, created_at DESC);

CREATE TRIGGER trg_beverage_submissions_updated_at
  BEFORE UPDATE ON public.beverage_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
