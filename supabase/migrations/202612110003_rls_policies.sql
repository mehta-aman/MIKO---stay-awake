-- MIKO Migration 0003: Row Level Security (RLS) policies and authoritative server-side eligibility checks.

-- Helper checking whether the authenticated caller has verified eligibility in jurisdiction_eligibility.
CREATE OR REPLACE FUNCTION public.is_eligible_authenticated_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.jurisdiction_eligibility je
    WHERE je.user_id = auth.uid()
      AND je.is_eligible = true
      AND je.eligibility_status = 'eligible'
  );
$$;

REVOKE ALL ON FUNCTION public.is_eligible_authenticated_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_eligible_authenticated_user() TO authenticated;

-- Enable RLS on EVERY table in public schema.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jurisdiction_policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jurisdiction_eligibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_change_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beverage_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beverage_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beverage_data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beverages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beverage_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beverage_nutrition ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beverage_submissions ENABLE ROW LEVEL SECURITY;

-- Revoke broad default privileges before granting least-privilege access.
REVOKE ALL ON public.jurisdiction_policy_versions FROM anon, authenticated;
GRANT SELECT ON public.jurisdiction_policy_versions TO authenticated;

REVOKE ALL ON public.jurisdiction_eligibility FROM anon, authenticated;
GRANT SELECT ON public.jurisdiction_eligibility TO authenticated;

REVOKE ALL ON public.consent_records FROM anon, authenticated;
GRANT SELECT, INSERT ON public.consent_records TO authenticated;

REVOKE ALL ON public.data_change_logs FROM anon, authenticated;
GRANT SELECT ON public.data_change_logs TO authenticated;

REVOKE ALL ON public.beverage_categories FROM anon, authenticated;
GRANT SELECT ON public.beverage_categories TO authenticated;

REVOKE ALL ON public.beverage_brands FROM anon, authenticated;
GRANT SELECT ON public.beverage_brands TO authenticated;

REVOKE ALL ON public.beverage_data_sources FROM anon, authenticated;
GRANT SELECT ON public.beverage_data_sources TO authenticated;

REVOKE ALL ON public.beverages FROM anon, authenticated;
GRANT SELECT ON public.beverages TO authenticated;

REVOKE ALL ON public.beverage_verifications FROM anon, authenticated;
GRANT SELECT ON public.beverage_verifications TO authenticated;

REVOKE ALL ON public.beverage_nutrition FROM anon, authenticated;
GRANT SELECT ON public.beverage_nutrition TO authenticated;

REVOKE ALL ON public.beverage_submissions FROM anon, authenticated;
GRANT SELECT, INSERT ON public.beverage_submissions TO authenticated;

-- User & account policies (strict owner-only isolation)
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY user_preferences_select_own ON public.user_preferences
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY user_preferences_insert_own ON public.user_preferences
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY user_preferences_update_own ON public.user_preferences
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY jurisdiction_policy_versions_read_auth ON public.jurisdiction_policy_versions
  FOR SELECT TO authenticated
  USING (true);

-- Users can only read their own eligibility record; writes happen only via server/service_role or RPC.
CREATE POLICY jurisdiction_eligibility_select_own ON public.jurisdiction_eligibility
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Append-only consent records: owner read and owner insert only.
CREATE POLICY consent_records_select_own ON public.consent_records
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY consent_records_insert_own ON public.consent_records
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY data_change_logs_select_own ON public.data_change_logs
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Official beverage catalogue read policies:
-- Only eligible authenticated users can read published & verified/manufacturer-supplied records.
-- Draft, rejected, community_submitted, unverified, and archived records never appear in catalogue queries.
CREATE POLICY beverage_categories_select_eligible ON public.beverage_categories
  FOR SELECT TO authenticated
  USING (is_active = true AND public.is_eligible_authenticated_user());

CREATE POLICY beverage_brands_select_eligible ON public.beverage_brands
  FOR SELECT TO authenticated
  USING (is_active = true AND public.is_eligible_authenticated_user());

CREATE POLICY beverage_data_sources_select_eligible ON public.beverage_data_sources
  FOR SELECT TO authenticated
  USING (public.is_eligible_authenticated_user());

CREATE POLICY beverages_select_published_verified ON public.beverages
  FOR SELECT TO authenticated
  USING (
    publication_status = 'published'
    AND verification_status IN ('verified', 'manufacturer_supplied')
    AND public.is_eligible_authenticated_user()
  );

CREATE POLICY beverage_verifications_select_published ON public.beverage_verifications
  FOR SELECT TO authenticated
  USING (
    status IN ('verified', 'manufacturer_supplied')
    AND public.is_eligible_authenticated_user()
    AND EXISTS (
      SELECT 1
      FROM public.beverages b
      WHERE b.id = beverage_id
        AND b.publication_status = 'published'
        AND b.verification_status IN ('verified', 'manufacturer_supplied')
    )
  );

CREATE POLICY beverage_nutrition_select_published ON public.beverage_nutrition
  FOR SELECT TO authenticated
  USING (
    public.is_eligible_authenticated_user()
    AND EXISTS (
      SELECT 1
      FROM public.beverages b
      WHERE b.id = beverage_id
        AND b.publication_status = 'published'
        AND b.verification_status IN ('verified', 'manufacturer_supplied')
    )
  );

-- Moderated user submissions: users can read and submit only their own pending submissions.
CREATE POLICY beverage_submissions_select_own ON public.beverage_submissions
  FOR SELECT TO authenticated
  USING (auth.uid() = submitted_by_user_id);

CREATE POLICY beverage_submissions_insert_own ON public.beverage_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = submitted_by_user_id
    AND moderation_status = 'pending_review'
  );
