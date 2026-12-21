ALTER TABLE public.venue_visits
  ADD COLUMN IF NOT EXISTS first_seen_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

CREATE INDEX IF NOT EXISTS venue_visits_user_invitation_idx
  ON public.venue_visits (user_id, invitation_id);

-- Guard: users cannot set verification times themselves ---------------------
CREATE OR REPLACE FUNCTION public.guard_venue_visit_verification()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_presence boolean := current_setting('hioutz.visit_presence_write', true) = '1';
BEGIN
  -- Server-side writers (service role, no user) are trusted.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- What a visit belongs to and when it started never changes.
    NEW.user_id := OLD.user_id;
    NEW.invitation_id := OLD.invitation_id;
    NEW.venue_id := OLD.venue_id;
    NEW.arrived_at := OLD.arrived_at;
    IF NOT v_presence THEN
      -- Presence is only recorded through confirm_visit_presence().
      NEW.verified := OLD.verified;
      NEW.first_seen_at := OLD.first_seen_at;
      NEW.last_seen_at := OLD.last_seen_at;
      NEW.closest_distance_m := OLD.closest_distance_m;
    END IF;
  ELSE
    NEW.arrived_at := now();
    NEW.left_at := NULL;
  END IF;

  IF NEW.verified THEN
    IF NEW.invitation_id IS NULL
       OR NEW.closest_distance_m IS NULL
       OR NEW.closest_distance_m > 150
       OR NOT EXISTS (
         SELECT 1 FROM public.date_invitations di
         WHERE di.id = NEW.invitation_id
           AND di.status = 'accepted'
           AND di.venue_id = NEW.venue_id
           AND (di.sender_id = NEW.user_id OR di.recipient_id = NEW.user_id)
       ) THEN
      NEW.verified := false;
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Times come from the server clock, never from the device.
    NEW.first_seen_at := CASE WHEN NEW.verified THEN now() END;
    NEW.last_seen_at := NEW.first_seen_at;
  ELSIF NOT NEW.verified THEN
    NEW.first_seen_at := OLD.first_seen_at;
    NEW.last_seen_at := OLD.last_seen_at;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_venue_visit_verification() FROM PUBLIC, anon, authenticated;

-- "I am still here": the device reports its distance, the server stamps the time
CREATE OR REPLACE FUNCTION public.confirm_visit_presence(_visit_id uuid, _distance_m numeric)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v public.venue_visits%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('status', 'unauthorized');
  END IF;
  IF _distance_m IS NULL OR _distance_m < 0 OR _distance_m > 50 THEN
    RETURN jsonb_build_object('status', 'too_far');
  END IF;

  SELECT * INTO v FROM public.venue_visits
  WHERE id = _visit_id AND user_id = auth.uid()
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;
  IF v.left_at IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'ended');
  END IF;

  PERFORM set_config('hioutz.visit_presence_write', '1', true);
  UPDATE public.venue_visits
  SET verified = true,
      closest_distance_m = LEAST(COALESCE(closest_distance_m, _distance_m), _distance_m),
      first_seen_at = COALESCE(first_seen_at, now()),
      last_seen_at = now()
  WHERE id = _visit_id
  RETURNING * INTO v;
  PERFORM set_config('hioutz.visit_presence_write', '0', true);

  RETURN jsonb_build_object(
    'status', CASE WHEN v.verified THEN 'ok' ELSE 'not_eligible' END,
    'stay_minutes', COALESCE(floor(EXTRACT(EPOCH FROM (v.last_seen_at - v.first_seen_at)) / 60), 0),
    'rateable', COALESCE(v.verified AND v.last_seen_at - v.first_seen_at >= interval '10 minutes', false)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.confirm_visit_presence(uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_visit_presence(uuid, numeric) TO authenticated, service_role;

INSERT INTO public.security_access_baseline (role, kind, object, reason)
SELECT 'authenticated', 'callable_function', 'confirm_visit_presence(uuid,numeric)',
       'Bestätigt die Anwesenheit beim eigenen laufenden Besuch; prüft den Besitzer selbst'
WHERE NOT EXISTS (
  SELECT 1 FROM public.security_access_baseline
  WHERE role = 'authenticated' AND kind = 'callable_function' AND object = 'confirm_visit_presence(uuid,numeric)'
);

-- A rating needs a GPS-confirmed stay of at least 10 minutes ------------------
CREATE OR REPLACE FUNCTION public.require_confirmed_visit_for_feedback()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_method text;
BEGIN
  -- Server-side writers and admins (test data) are not checked.
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  SELECT vv.verification_method INTO v_method
  FROM public.venue_visits vv
  WHERE vv.user_id = NEW.user_id
    AND vv.invitation_id = NEW.invitation_id
    AND vv.verified
    AND vv.first_seen_at IS NOT NULL
    AND vv.last_seen_at - vv.first_seen_at >= interval '10 minutes'
  ORDER BY vv.last_seen_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'VISIT_NOT_CONFIRMED: a rating needs a GPS-confirmed stay of at least 10 minutes'
      USING ERRCODE = 'P0001';
  END IF;

  -- Whether the visit was confirmed is decided here, not by the device.
  NEW.visit_verified := true;
  NEW.visit_verification_method := v_method;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.require_confirmed_visit_for_feedback() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS require_confirmed_visit_for_feedback ON public.date_feedback;
CREATE TRIGGER require_confirmed_visit_for_feedback
  BEFORE INSERT ON public.date_feedback
  FOR EACH ROW EXECUTE FUNCTION public.require_confirmed_visit_for_feedback();