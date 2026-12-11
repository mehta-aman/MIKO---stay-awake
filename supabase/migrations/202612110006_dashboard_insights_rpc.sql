-- MIKO Migration 0006: Bounded, timezone-aware, RLS-protected dashboard & insights RPCs.
-- Uses SECURITY INVOKER so PostgreSQL enforces caller RLS policies on consumption_sessions and consumption_entries.

CREATE OR REPLACE FUNCTION public.get_bounded_consumption_sessions(
  p_start_at timestamptz,
  p_end_at timestamptz
)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  title text,
  started_at timestamptz,
  ended_at timestamptz,
  status text,
  client_revision integer,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    s.id,
    s.user_id,
    s.title,
    s.started_at,
    s.ended_at,
    s.status,
    s.client_revision,
    s.created_at,
    s.updated_at
  FROM public.consumption_sessions s
  WHERE s.user_id = auth.uid()
    AND public.is_eligible_authenticated_user()
    AND s.status <> 'archived'
    AND (
      (s.started_at >= p_start_at AND s.started_at <= p_end_at)
      OR EXISTS (
        SELECT 1
        FROM public.consumption_entries e
        WHERE e.session_id = s.id
          AND e.user_id = auth.uid()
          AND e.consumed_at >= p_start_at
          AND e.consumed_at <= p_end_at
      )
    )
  ORDER BY s.started_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_bounded_consumption_entries(
  p_start_at timestamptz,
  p_end_at timestamptz
)
RETURNS TABLE (
  id uuid,
  session_id uuid,
  user_id uuid,
  beverage_id uuid,
  beverage_name_snapshot text,
  brand_name_snapshot text,
  category_name_snapshot text,
  abv_percentage_snapshot numeric,
  source_name_snapshot text,
  verification_status_snapshot text,
  volume_ml numeric,
  ethanol_grams numeric,
  alcohol_calories numeric,
  calculation_version text,
  consumed_at timestamptz,
  notes text,
  client_idempotency_key uuid,
  client_revision integer,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    e.id,
    e.session_id,
    e.user_id,
    e.beverage_id,
    e.beverage_name_snapshot,
    e.brand_name_snapshot,
    e.category_name_snapshot,
    e.abv_percentage_snapshot,
    e.source_name_snapshot,
    e.verification_status_snapshot,
    e.volume_ml,
    e.ethanol_grams,
    e.alcohol_calories,
    e.calculation_version,
    e.consumed_at,
    e.notes,
    e.client_idempotency_key,
    e.client_revision,
    e.created_at,
    e.updated_at
  FROM public.consumption_entries e
  WHERE e.user_id = auth.uid()
    AND public.is_eligible_authenticated_user()
    AND e.consumed_at >= p_start_at
    AND e.consumed_at <= p_end_at
  ORDER BY e.consumed_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.get_period_consumption_summary(
  p_start_at timestamptz,
  p_end_at timestamptz
)
RETURNS TABLE (
  session_count integer,
  entry_count integer,
  total_volume_ml numeric,
  total_ethanol_grams numeric,
  total_alcohol_calories numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT
    COUNT(DISTINCT e.session_id)::integer AS session_count,
    COUNT(e.id)::integer AS entry_count,
    COALESCE(SUM(e.volume_ml), 0)::numeric(12, 2) AS total_volume_ml,
    COALESCE(SUM(e.ethanol_grams), 0)::numeric(14, 6) AS total_ethanol_grams,
    COALESCE(SUM(e.alcohol_calories), 0)::numeric(14, 6) AS total_alcohol_calories
  FROM public.consumption_entries e
  WHERE e.user_id = auth.uid()
    AND public.is_eligible_authenticated_user()
    AND e.consumed_at >= p_start_at
    AND e.consumed_at <= p_end_at;
$$;

REVOKE ALL ON FUNCTION public.get_bounded_consumption_sessions(timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bounded_consumption_sessions(timestamptz, timestamptz) TO authenticated;

REVOKE ALL ON FUNCTION public.get_bounded_consumption_entries(timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_bounded_consumption_entries(timestamptz, timestamptz) TO authenticated;

REVOKE ALL ON FUNCTION public.get_period_consumption_summary(timestamptz, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_period_consumption_summary(timestamptz, timestamptz) TO authenticated;
