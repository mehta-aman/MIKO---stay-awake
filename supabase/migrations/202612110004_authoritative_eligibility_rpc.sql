-- MIKO Migration 0004: Authoritative server-side jurisdiction eligibility evaluation RPC.
-- Preserves draft legal thresholds and legal_review_status = 'pending_legal_review'.
-- Fails closed whenever policy status is not 'approved'. Never trusts client-provided approval flags.

UPDATE public.jurisdiction_policy_versions
SET policy_rules = $policy_json$
{
  "countries": {
    "IN": {
      "requiresStateSelection": true,
      "states": {
        "IN-AN": { "ruleType": "minimum_age", "minimumLegalAgeYears": 18 },
        "IN-AP": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-AR": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-AS": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-BR": { "ruleType": "prohibited", "minimumLegalAgeYears": null },
        "IN-CH": { "ruleType": "minimum_age", "minimumLegalAgeYears": 25 },
        "IN-CG": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-DN": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-DL": { "ruleType": "minimum_age", "minimumLegalAgeYears": 25 },
        "IN-GA": { "ruleType": "minimum_age", "minimumLegalAgeYears": 18 },
        "IN-GJ": { "ruleType": "prohibited", "minimumLegalAgeYears": null },
        "IN-HR": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-HP": { "ruleType": "minimum_age", "minimumLegalAgeYears": 18 },
        "IN-JK": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-JH": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-KA": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-KL": { "ruleType": "minimum_age", "minimumLegalAgeYears": 23 },
        "IN-LD": { "ruleType": "prohibited", "minimumLegalAgeYears": null },
        "IN-MP": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-MH": { "ruleType": "minimum_age", "minimumLegalAgeYears": 25 },
        "IN-MN": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-ML": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-MZ": { "ruleType": "prohibited", "minimumLegalAgeYears": null },
        "IN-NL": { "ruleType": "prohibited", "minimumLegalAgeYears": null },
        "IN-OD": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-PY": { "ruleType": "minimum_age", "minimumLegalAgeYears": 18 },
        "IN-PB": { "ruleType": "minimum_age", "minimumLegalAgeYears": 25 },
        "IN-RJ": { "ruleType": "minimum_age", "minimumLegalAgeYears": 18 },
        "IN-SK": { "ruleType": "minimum_age", "minimumLegalAgeYears": 18 },
        "IN-TN": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-TG": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-TR": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-UP": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-UK": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 },
        "IN-WB": { "ruleType": "minimum_age", "minimumLegalAgeYears": 21 }
      }
    }
  }
}
$policy_json$::jsonb
WHERE policy_version = '2026.02-in-draft'
  AND legal_review_status = 'pending_legal_review';

-- Authoritative server-side eligibility evaluation RPC.
-- Clients submit only date of birth, country code, and optional state code.
-- Server reads versioned jurisdiction_policy_versions, fails closed when not 'approved',
-- evaluates age/rule, persists jurisdiction_eligibility, and logs an audit entry.
CREATE OR REPLACE FUNCTION public.evaluate_and_record_eligibility(
  p_date_of_birth date,
  p_country_code text,
  p_state_code text DEFAULT NULL
)
RETURNS TABLE (
  is_eligible boolean,
  eligibility_status text,
  policy_version text,
  legal_review_status text,
  minimum_legal_age_years integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_user_id uuid := auth.uid();
  v_country text := upper(trim(coalesce(p_country_code, '')));
  v_state text := nullif(upper(trim(coalesce(p_state_code, ''))), '');
  v_policy public.jurisdiction_policy_versions%ROWTYPE;
  v_country_rule jsonb;
  v_state_rule jsonb;
  v_rule_type text;
  v_min_age integer := NULL;
  v_age_years integer;
  v_status text := 'unsupported_jurisdiction';
  v_eligible boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to evaluate jurisdiction eligibility.';
  END IF;

  IF p_date_of_birth IS NULL OR p_date_of_birth < DATE '1900-01-01' OR p_date_of_birth > CURRENT_DATE THEN
    RAISE EXCEPTION 'Invalid date of birth supplied.';
  END IF;

  IF char_length(v_country) <> 2 THEN
    RAISE EXCEPTION 'Country code must be a 2-letter ISO code.';
  END IF;

  -- Prefer the latest approved policy; fall back to the latest policy version so unapproved
  -- policies fail closed rather than allowing self-approval.
  SELECT jpv.*
  INTO v_policy
  FROM public.jurisdiction_policy_versions AS jpv
  WHERE jpv.legal_review_status = 'approved'
  ORDER BY jpv.approved_at DESC NULLS LAST, jpv.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    SELECT jpv.*
    INTO v_policy
    FROM public.jurisdiction_policy_versions AS jpv
    ORDER BY jpv.created_at DESC
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No jurisdiction policy version is configured.';
  END IF;

  IF v_policy.legal_review_status <> 'approved' THEN
    v_status := 'policy_pending_legal_review';
    v_eligible := false;
    v_min_age := NULL;
  ELSE
    v_country_rule := v_policy.policy_rules -> 'countries' -> v_country;
    IF v_country_rule IS NULL THEN
      v_status := 'unsupported_jurisdiction';
      v_eligible := false;
    ELSE
      IF coalesce((v_country_rule ->> 'requiresStateSelection')::boolean, false) THEN
        IF v_state IS NULL THEN
          v_state_rule := NULL;
        ELSE
          v_state_rule := v_country_rule -> 'states' -> v_state;
        END IF;
      ELSE
        v_state_rule := COALESCE(v_country_rule -> 'states' -> v_state, v_country_rule);
      END IF;

      IF v_state_rule IS NULL THEN
        v_status := 'unsupported_jurisdiction';
        v_eligible := false;
      ELSE
        v_rule_type := v_state_rule ->> 'ruleType';
        IF v_rule_type = 'prohibited' THEN
          v_status := 'prohibited_jurisdiction';
          v_eligible := false;
        ELSIF v_rule_type = 'minimum_age' THEN
          v_min_age := (v_state_rule ->> 'minimumLegalAgeYears')::integer;
          v_age_years := EXTRACT(YEAR FROM age(CURRENT_DATE, p_date_of_birth))::integer;
          IF v_min_age IS NULL THEN
            v_status := 'unsupported_jurisdiction';
            v_eligible := false;
          ELSIF v_age_years < v_min_age THEN
            v_status := 'underage';
            v_eligible := false;
          ELSE
            v_status := 'eligible';
            v_eligible := true;
          END IF;
        ELSE
          v_status := 'unsupported_jurisdiction';
          v_eligible := false;
        END IF;
      END IF;
    END IF;
  END IF;

  INSERT INTO public.jurisdiction_eligibility (
    user_id,
    date_of_birth,
    country_code,
    state_code,
    policy_version,
    eligibility_status,
    is_eligible,
    minimum_legal_age_years,
    evaluated_at
  )
  VALUES (
    v_user_id,
    p_date_of_birth,
    v_country,
    v_state,
    v_policy.policy_version,
    v_status,
    v_eligible,
    v_min_age,
    timezone('utc', now())
  )
  ON CONFLICT (user_id) DO UPDATE SET
    date_of_birth = EXCLUDED.date_of_birth,
    country_code = EXCLUDED.country_code,
    state_code = EXCLUDED.state_code,
    policy_version = EXCLUDED.policy_version,
    eligibility_status = EXCLUDED.eligibility_status,
    is_eligible = EXCLUDED.is_eligible,
    minimum_legal_age_years = EXCLUDED.minimum_legal_age_years,
    evaluated_at = EXCLUDED.evaluated_at;

  INSERT INTO public.data_change_logs (user_id, entity_name, action, metadata)
  VALUES (
    v_user_id,
    'jurisdiction_eligibility',
    'eligibility_check',
    jsonb_build_object(
      'country_code', v_country,
      'state_code', v_state,
      'policy_version', v_policy.policy_version,
      'legal_review_status', v_policy.legal_review_status,
      'eligibility_status', v_status,
      'is_eligible', v_eligible
    )
  );

  RETURN QUERY
  SELECT v_eligible, v_status, v_policy.policy_version, v_policy.legal_review_status, v_min_age;
END;
$$;

REVOKE ALL ON FUNCTION public.evaluate_and_record_eligibility(date, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.evaluate_and_record_eligibility(date, text, text) TO authenticated;
