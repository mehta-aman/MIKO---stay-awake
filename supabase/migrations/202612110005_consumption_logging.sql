-- MIKO Migration 0005: Consumption sessions, consumption entries, dynamic session totals, audit logging, and RLS.

-- 1. Drinking / consumption sessions.
CREATE TABLE public.consumption_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  title text CHECK (title IS NULL OR char_length(trim(title)) <= 120),
  started_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  ended_at timestamptz,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  client_revision integer NOT NULL DEFAULT 1 CHECK (client_revision >= 1),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_consumption_sessions_id_user UNIQUE (id, user_id),
  CONSTRAINT chk_session_time_order CHECK (ended_at IS NULL OR ended_at >= started_at)
);

CREATE INDEX idx_consumption_sessions_user_started
  ON public.consumption_sessions (user_id, started_at DESC);

CREATE TRIGGER trg_consumption_sessions_updated_at
  BEFORE UPDATE ON public.consumption_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 2. Individual consumption entries with historical beverage snapshots and decimal-safe NUMERIC totals.
CREATE TABLE public.consumption_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  beverage_id uuid REFERENCES public.beverages (id) ON DELETE SET NULL,
  beverage_name_snapshot text NOT NULL CHECK (char_length(trim(beverage_name_snapshot)) > 0),
  brand_name_snapshot text,
  category_name_snapshot text,
  abv_percentage_snapshot numeric(5, 2) NOT NULL CHECK (abv_percentage_snapshot >= 0 AND abv_percentage_snapshot <= 100),
  source_name_snapshot text,
  verification_status_snapshot text NOT NULL DEFAULT 'verified' CHECK (
    verification_status_snapshot IN ('verified', 'manufacturer_supplied', 'community_submitted', 'unverified', 'archived')
  ),
  volume_ml numeric(10, 2) NOT NULL CHECK (volume_ml >= 0),
  ethanol_grams numeric(14, 6) NOT NULL CHECK (ethanol_grams >= 0),
  alcohol_calories numeric(14, 6) NOT NULL CHECK (alcohol_calories >= 0),
  calculation_version text NOT NULL DEFAULT '1.0.0',
  consumed_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  client_idempotency_key uuid NOT NULL,
  client_revision integer NOT NULL DEFAULT 1 CHECK (client_revision >= 1),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  -- Composite FK guarantees an entry can NEVER belong to another user's session.
  CONSTRAINT fk_consumption_entries_session_owner
    FOREIGN KEY (session_id, user_id)
    REFERENCES public.consumption_sessions (id, user_id)
    ON DELETE CASCADE,
  CONSTRAINT uq_consumption_entries_idempotency UNIQUE (user_id, client_idempotency_key)
);

CREATE INDEX idx_consumption_entries_session_consumed
  ON public.consumption_entries (session_id, consumed_at DESC);

CREATE INDEX idx_consumption_entries_user_consumed
  ON public.consumption_entries (user_id, consumed_at DESC);

-- Authoritative server-side calculation trigger ensuring decimal-safe ethanol_grams and alcohol_calories
-- are always derived consistently from volume_ml and abv_percentage_snapshot.
CREATE OR REPLACE FUNCTION public.compute_consumption_entry_metrics()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_ethanol numeric;
  v_calories numeric;
BEGIN
  v_ethanol := public.calculate_ethanol_grams(NEW.volume_ml, NEW.abv_percentage_snapshot);
  IF v_ethanol IS NULL THEN
    RAISE EXCEPTION 'Invalid volume_ml or abv_percentage_snapshot for alcohol calculation.';
  END IF;

  v_calories := public.calculate_alcohol_calories(v_ethanol);
  NEW.ethanol_grams := v_ethanol;
  NEW.alcohol_calories := v_calories;
  NEW.calculation_version := '1.0.0';
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_consumption_entries_compute_metrics
  BEFORE INSERT OR UPDATE OF volume_ml, abv_percentage_snapshot ON public.consumption_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_consumption_entry_metrics();

CREATE TRIGGER trg_consumption_entries_updated_at
  BEFORE UPDATE ON public.consumption_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Audit logging triggers for consumption sessions and entries.
CREATE OR REPLACE FUNCTION public.log_consumption_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action text := lower(TG_OP);
  v_user_id uuid;
  v_entity_id uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_user_id := OLD.user_id;
    v_entity_id := OLD.id;
  ELSE
    v_user_id := NEW.user_id;
    v_entity_id := NEW.id;
  END IF;

  INSERT INTO public.data_change_logs (user_id, entity_name, entity_id, action, metadata)
  VALUES (
    v_user_id,
    TG_TABLE_NAME,
    v_entity_id,
    v_action,
    jsonb_build_object('table', TG_TABLE_NAME, 'op', TG_OP)
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_consumption_sessions_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.consumption_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.log_consumption_change();

CREATE TRIGGER trg_consumption_entries_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.consumption_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.log_consumption_change();

-- Single-source-of-truth dynamic session totals view (security_invoker preserves caller RLS).
CREATE VIEW public.consumption_session_totals
WITH (security_invoker = true)
AS
SELECT
  s.id AS session_id,
  s.user_id,
  s.title,
  s.started_at,
  s.ended_at,
  s.status,
  s.client_revision,
  s.created_at,
  s.updated_at,
  COUNT(e.id)::integer AS entry_count,
  COALESCE(SUM(e.volume_ml), 0)::numeric(12, 2) AS total_volume_ml,
  COALESCE(SUM(e.ethanol_grams), 0)::numeric(14, 6) AS total_ethanol_grams,
  COALESCE(SUM(e.alcohol_calories), 0)::numeric(14, 6) AS total_alcohol_calories
FROM public.consumption_sessions s
LEFT JOIN public.consumption_entries e
  ON e.session_id = s.id AND e.user_id = s.user_id
GROUP BY s.id;

-- Row Level Security on every new consumption table.
ALTER TABLE public.consumption_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumption_entries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.consumption_sessions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consumption_sessions TO authenticated;

REVOKE ALL ON public.consumption_entries FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.consumption_entries TO authenticated;

REVOKE ALL ON public.consumption_session_totals FROM anon, authenticated;
GRANT SELECT ON public.consumption_session_totals TO authenticated;

-- Strict owner-only + eligible-user isolation on consumption_sessions.
CREATE POLICY consumption_sessions_select_own ON public.consumption_sessions
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND public.is_eligible_authenticated_user());

CREATE POLICY consumption_sessions_insert_own ON public.consumption_sessions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_eligible_authenticated_user());

CREATE POLICY consumption_sessions_update_own ON public.consumption_sessions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.is_eligible_authenticated_user())
  WITH CHECK (auth.uid() = user_id AND public.is_eligible_authenticated_user());

CREATE POLICY consumption_sessions_delete_own ON public.consumption_sessions
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND public.is_eligible_authenticated_user());

-- Strict owner-only + eligible-user + parent-session-ownership checks on consumption_entries.
CREATE POLICY consumption_entries_select_own ON public.consumption_entries
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id AND public.is_eligible_authenticated_user());

CREATE POLICY consumption_entries_insert_own ON public.consumption_entries
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.is_eligible_authenticated_user()
    AND EXISTS (
      SELECT 1
      FROM public.consumption_sessions s
      WHERE s.id = session_id
        AND s.user_id = auth.uid()
    )
  );

CREATE POLICY consumption_entries_update_own ON public.consumption_entries
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.is_eligible_authenticated_user())
  WITH CHECK (
    auth.uid() = user_id
    AND public.is_eligible_authenticated_user()
    AND EXISTS (
      SELECT 1
      FROM public.consumption_sessions s
      WHERE s.id = session_id
        AND s.user_id = auth.uid()
    )
  );

CREATE POLICY consumption_entries_delete_own ON public.consumption_entries
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND public.is_eligible_authenticated_user());
