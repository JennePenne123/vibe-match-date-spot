CREATE OR REPLACE FUNCTION public.protect_date_group_results()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_setting('hioutz.group_results_write', true) IS DISTINCT FROM '1' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.results := NULL;
      NEW.results_at := NULL;
    ELSE
      NEW.results := OLD.results;
      NEW.results_at := OLD.results_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_protect_date_group_results ON public.date_groups;
CREATE TRIGGER trg_protect_date_group_results
  BEFORE INSERT OR UPDATE ON public.date_groups
  FOR EACH ROW EXECUTE FUNCTION public.protect_date_group_results();

-- A member's answer is written only by submit_group_mood.
CREATE OR REPLACE FUNCTION public.protect_date_group_member_answer()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_setting('hioutz.group_mood_write', true) IS DISTINCT FROM '1' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.preferences_submitted := false;
      NEW.preferences_data := '{}'::jsonb;
    ELSE
      NEW.preferences_submitted := OLD.preferences_submitted;
      NEW.preferences_data := OLD.preferences_data;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_protect_date_group_member_answer
  BEFORE INSERT OR UPDATE ON public.date_group_members
  FOR EACH ROW EXECUTE FUNCTION public.protect_date_group_member_answer();

CREATE OR REPLACE FUNCTION public.submit_group_mood(_group_id uuid, _cuisines text[], _vibes text[], _venue_types text[])
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _c text[] := COALESCE(_cuisines, '{}');
  _v text[] := COALESCE(_vibes, '{}');
  _t text[] := COALESCE(_venue_types, '{}');
  _member public.date_group_members%ROWTYPE;
  _status text;
  _updated integer;
BEGIN
  IF _uid IS NULL OR _group_id IS NULL THEN RETURN 'not_member'; END IF;

  IF cardinality(_c) > 12 OR cardinality(_v) > 12 OR cardinality(_t) > 12
     OR EXISTS (
       SELECT 1 FROM unnest(_c || _v || _t) AS x
       WHERE x IS NULL OR x !~ '^[a-z_]{1,40}$'
     ) THEN
    RETURN 'invalid';
  END IF;

  SELECT * INTO _member FROM public.date_group_members
  WHERE group_id = _group_id AND user_id = _uid;
  IF NOT FOUND OR _member.invitation_status = 'declined' THEN RETURN 'not_member'; END IF;

  SELECT status INTO _status FROM public.date_groups WHERE id = _group_id;
  IF _status IN ('cancelled', 'completed') THEN RETURN 'closed'; END IF;
  IF _member.preferences_submitted THEN RETURN 'already_submitted'; END IF;

  PERFORM set_config('hioutz.group_mood_write', '1', true);
  UPDATE public.date_group_members
  SET preferences_data = jsonb_build_object('cuisines', to_jsonb(_c), 'vibes', to_jsonb(_v), 'venueTypes', to_jsonb(_t)),
      preferences_submitted = true,
      invitation_status = 'accepted',
      joined_at = COALESCE(joined_at, now())
  WHERE id = _member.id AND NOT preferences_submitted;
  GET DIAGNOSTICS _updated = ROW_COUNT;
  PERFORM set_config('hioutz.group_mood_write', '0', true);

  IF _updated = 0 THEN RETURN 'already_submitted'; END IF;
  RETURN 'ok';
END;
$function$;

REVOKE ALL ON FUNCTION public.protect_date_group_member_answer() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_date_group_results() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_group_mood(uuid, text[], text[], text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_group_mood(uuid, text[], text[], text[]) TO authenticated, service_role;