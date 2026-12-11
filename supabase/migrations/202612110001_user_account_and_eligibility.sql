-- MIKO Migration 0001: User accounts, preferences, jurisdiction eligibility, and historical consent records.
-- Requires PostgreSQL 15+ (Supabase standard). Never store service-role credentials in client code.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared trigger function to maintain updated_at timestamps.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- Trigger helper to prevent UPDATE or DELETE on append-only audit/consent tables.
CREATE OR REPLACE FUNCTION public.prevent_row_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Rows in % are immutable and cannot be updated or deleted.', TG_TABLE_NAME;
END;
$$;

-- 1. User profiles (minimal personal data, strictly isolated via RLS).
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(trim(display_name)) <= 80),
  locale text NOT NULL DEFAULT 'en-IN',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. User preferences (configurable locale, units, and theme).
CREATE TABLE public.user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'en-IN',
  volume_unit text NOT NULL DEFAULT 'ml' CHECK (volume_unit IN ('ml', 'fl_oz')),
  pure_alcohol_unit text NOT NULL DEFAULT 'grams' CHECK (pure_alcohol_unit IN ('grams', 'oz')),
  concentration_unit text NOT NULL DEFAULT 'abv_percentage' CHECK (concentration_unit IN ('abv_percentage')),
  theme_mode text NOT NULL DEFAULT 'light' CHECK (theme_mode IN ('light', 'dark')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Versioned jurisdiction eligibility policies (managed exclusively by server/service_role).
CREATE TABLE public.jurisdiction_policy_versions (
  policy_version text PRIMARY KEY,
  legal_review_status text NOT NULL CHECK (legal_review_status IN ('pending_legal_review', 'approved', 'retired')),
  policy_rules jsonb NOT NULL,
  review_notes text,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

INSERT INTO public.jurisdiction_policy_versions (
  policy_version,
  legal_review_status,
  policy_rules,
  review_notes
)
VALUES (
  '2026.02-in-draft',
  'pending_legal_review',
  '{"country":"IN","note":"Provisional state-level Indian minimum age rules requiring formal legal review before production enforcement."}'::jsonb,
  'Initial draft policy placeholder; must reach legal_review_status = approved before production eligibility.'
)
ON CONFLICT (policy_version) DO NOTHING;

-- 4. User jurisdiction eligibility records (DOB protected; users cannot self-approve or alter policy versions).
CREATE TABLE public.jurisdiction_eligibility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  date_of_birth date NOT NULL CHECK (date_of_birth >= DATE '1900-01-01' AND date_of_birth <= CURRENT_DATE),
  country_code text NOT NULL CHECK (char_length(country_code) = 2),
  state_code text,
  policy_version text NOT NULL REFERENCES public.jurisdiction_policy_versions (policy_version),
  eligibility_status text NOT NULL CHECK (
    eligibility_status IN (
      'eligible',
      'underage',
      'unsupported_jurisdiction',
      'prohibited_jurisdiction',
      'policy_pending_legal_review'
    )
  ),
  is_eligible boolean NOT NULL DEFAULT false,
  minimum_legal_age_years integer,
  evaluated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_jurisdiction_eligibility_user UNIQUE (user_id),
  CONSTRAINT chk_eligible_matches_status CHECK (
    (eligibility_status = 'eligible' AND is_eligible = true) OR
    (eligibility_status <> 'eligible' AND is_eligible = false)
  )
);

CREATE INDEX idx_jurisdiction_eligibility_user_eligible
  ON public.jurisdiction_eligibility (user_id, is_eligible);

CREATE TRIGGER trg_jurisdiction_eligibility_updated_at
  BEFORE UPDATE ON public.jurisdiction_eligibility
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 5. Historical consent records (append-only; preserves every policy & optional consent change).
CREATE TABLE public.consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  consent_type text NOT NULL CHECK (consent_type IN ('privacy_policy', 'awareness_reminders', 'product_updates')),
  policy_version text NOT NULL,
  granted boolean NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_consent_records_user_type_time
  ON public.consent_records (user_id, consent_type, recorded_at DESC);

CREATE TRIGGER trg_consent_records_immutable
  BEFORE UPDATE OR DELETE ON public.consent_records
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_row_mutation();

-- 6. Data change audit log (append-only; preserves key account/policy/data lifecycle history).
CREATE TABLE public.data_change_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  entity_name text NOT NULL,
  entity_id uuid,
  action text NOT NULL CHECK (action IN ('insert', 'update', 'delete', 'export', 'consent_change', 'eligibility_check')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  recorded_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX idx_data_change_logs_user_time
  ON public.data_change_logs (user_id, recorded_at DESC);

CREATE TRIGGER trg_data_change_logs_immutable
  BEFORE UPDATE OR DELETE ON public.data_change_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_row_mutation();
