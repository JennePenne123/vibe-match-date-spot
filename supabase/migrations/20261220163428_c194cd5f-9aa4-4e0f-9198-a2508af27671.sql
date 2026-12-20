ALTER TABLE public.date_groups
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'food',
  ADD COLUMN IF NOT EXISTS results jsonb,
  ADD COLUMN IF NOT EXISTS results_at timestamptz;

CREATE TABLE public.date_group_locations (
  group_id uuid PRIMARY KEY REFERENCES public.date_groups(id) ON DELETE CASCADE,
  latitude numeric NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude numeric NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.date_group_locations TO authenticated;
GRANT ALL ON public.date_group_locations TO service_role;

ALTER TABLE public.date_group_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Creator can view group location" ON public.date_group_locations
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.date_groups g WHERE g.id = group_id AND g.creator_id = (SELECT auth.uid())));

CREATE POLICY "Creator can set group location" ON public.date_group_locations
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.date_groups g WHERE g.id = group_id AND g.creator_id = (SELECT auth.uid())));

-- Stored suggestions are written by the server only.
CREATE OR REPLACE FUNCTION public.protect_date_group_results()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF current_setting('hioutz.group_results_write', true) IS DISTINCT FROM '1' THEN
    NEW.results := OLD.results;
    NEW.results_at := OLD.results_at;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_protect_date_group_results
  BEFORE UPDATE ON public.date_groups
  FOR EACH ROW EXECUTE FUNCTION public.protect_date_group_results();

CREATE OR REPLACE FUNCTION public.date_group_candidates(_group_id uuid, _radius_km numeric)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _category text; _lat numeric; _lng numeric;
  np integer; nv integer;
  lat_d numeric; lng_d numeric; _res jsonb;
BEGIN
  SELECT g.category, l.latitude, l.longitude INTO _category, _lat, _lng
  FROM public.date_groups g
  JOIN public.date_group_locations l ON l.group_id = g.id
  WHERE g.id = _group_id;
  IF NOT FOUND THEN RETURN '[]'::jsonb; END IF;

  lat_d := _radius_km / 111.0;
  lng_d := _radius_km / (111.0 * GREATEST(cos(radians(_lat::float8)), 0.1));

  WITH mem AS (
    SELECT m.user_id,
      ARRAY(SELECT jsonb_array_elements_text(
        (CASE WHEN jsonb_typeof(m.preferences_data->'cuisines') = 'array' THEN m.preferences_data->'cuisines' ELSE '[]'::jsonb END)
        || (CASE WHEN jsonb_typeof(m.preferences_data->'venueTypes') = 'array' THEN m.preferences_data->'venueTypes' ELSE '[]'::jsonb END)
      )) AS picks,
      ARRAY(SELECT jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(m.preferences_data->'vibes') = 'array' THEN m.preferences_data->'vibes' ELSE '[]'::jsonb END
      )) AS vibes
    FROM public.date_group_members m
    WHERE m.group_id = _group_id AND m.invitation_status = 'accepted' AND m.preferences_submitted
  ), cnt AS (
    SELECT count(*) FILTER (WHERE cardinality(picks) > 0) AS np,
           count(*) FILTER (WHERE cardinality(vibes) > 0) AS nv
    FROM mem
  ), allp AS (
    SELECT DISTINCT p FROM mem, unnest(mem.picks) p
  ), allv AS (
    SELECT DISTINCT x FROM mem, unnest(mem.vibes) x
  ), cand AS (
    SELECT v.id, btrim(v.name) AS name, v.cuisine_type, v.rating,
      NULLIF(NULLIF(btrim(COALESCE(v.address, '')), ''), 'Address not available') AS address,
      COALESCE(
        CASE WHEN jsonb_typeof(v.photos) = 'array' THEN v.photos->0->>'url' END,
        v.image_url
      ) AS img,
      lower(COALESCE(v.cuisine_type, '')) AS c,
      COALESCE(v.tags, '{}') AS t,
      6371 * 2 * asin(sqrt(
        power(sin(radians((v.latitude - _lat)::float8) / 2), 2) +
        cos(radians(_lat::float8)) * cos(radians(v.latitude::float8)) *
        power(sin(radians((v.longitude - _lng)::float8) / 2), 2)
      )) AS km
    FROM public.venues v
    WHERE v.is_active
      AND v.latitude BETWEEN _lat - lat_d AND _lat + lat_d
      AND v.longitude BETWEEN _lng - lng_d AND _lng + lng_d
      AND COALESCE(btrim(v.name), '') <> ''
      AND public.date_link_venue_in_category(_category, v.cuisine_type, v.tags)
      AND NOT COALESCE(v.tags, '{}') && ARRAY['grocery','supermarket','convenience-store','gas-station','food-delivery','catering','supermarkt','tankstelle','food-grocery','pharmacy']
      AND v.name !~* '(^|\W)(netto|aldi|lidl|rewe|edeka|penny|kaufland|rossmann|lieferando|mcdonald|burger king|subway|kfc|tankstelle)(\W|$)'
  ), m AS (
    SELECT cand.*,
      ARRAY(SELECT a.p FROM allp a
            WHERE cand.c = ANY (public.date_link_pick_labels(a.p)) OR cand.t && public.date_link_pick_labels(a.p)
            ORDER BY a.p) AS mp,
      ARRAY(SELECT a.x FROM allv a WHERE cand.t && public.date_link_vibe_tags(a.x) ORDER BY a.x) AS mv
    FROM cand
    WHERE cand.km <= _radius_km
  ), s AS (
    SELECT m.*, cnt.np, cnt.nv,
      (SELECT count(*) FROM mem WHERE mem.picks && m.mp) AS n_match,
      (SELECT count(*) FROM mem WHERE mem.vibes && m.mv) AS n_vibe
    FROM m CROSS JOIN cnt
  ), p AS (
    SELECT s.*,
      CASE WHEN s.np > 0 AND s.n_match = s.np THEN 0
           WHEN s.n_match > 0 THEN 1 ELSE 2 END AS tier,
      CASE WHEN s.n_match > 0 THEN
             (CASE WHEN s.n_match = s.np THEN 'all:' ELSE 'some:' END) || s.mp[1]
           ELSE 'none' END AS grp,
      (CASE WHEN s.np > 0 AND s.n_match = s.np THEN 40
            WHEN s.n_match > 0 THEN 14 + 16.0 * s.n_match / s.np ELSE 0 END
       + CASE WHEN s.nv > 0 THEN 12.0 * s.n_vibe / s.nv ELSE 0 END
       + LEAST(GREATEST((COALESCE(s.rating, 3.5) - 3.5) * 6, 0), 9)
       + CASE WHEN s.img IS NOT NULL AND s.img NOT LIKE '%maps.googleapis.com%' THEN 4 ELSE 0 END
       + CASE WHEN s.address IS NOT NULL THEN 4 ELSE 0 END
       - s.km * 1.2)::numeric AS points
    FROM s
  ), d AS (
    SELECT p.*, row_number() OVER (PARTITION BY lower(p.name) ORDER BY p.points DESC, p.id) AS name_rn FROM p
  ), r AS (
    SELECT d.*, row_number() OVER (PARTITION BY d.grp ORDER BY d.points DESC, d.id) AS rn
    FROM d WHERE d.name_rn = 1
  ), top AS (
    SELECT * FROM r ORDER BY tier, rn, points DESC, id LIMIT 3
  )
  SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id', top.id,
      'name', top.name,
      'address', top.address,
      'image', CASE WHEN top.img NOT LIKE '%maps.googleapis.com%' THEN top.img END,
      'cuisine', top.cuisine_type,
      'rating', top.rating,
      'score', round(LEAST(97, GREATEST(70, 74 + top.points * 0.42))),
      'match', jsonb_build_object(
        'who', CASE WHEN top.tier = 0 THEN 'all' WHEN top.tier = 1 THEN 'some' ELSE 'none' END,
        'count', top.n_match,
        'of', top.np,
        'picks', to_jsonb(top.mp),
        'vibes', to_jsonb(top.mv)
      )
    )) ORDER BY top.tier, top.rn, top.points DESC, top.id)
  INTO _res FROM top;

  RETURN COALESCE(_res, '[]'::jsonb);
END;
$function$;

CREATE OR REPLACE FUNCTION public.compute_date_group_results(_group_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _res jsonb;
  _answers integer;
BEGIN
  -- One computation per group at a time, so two answers arriving together
  -- cannot store a list that misses one of them.
  PERFORM 1 FROM public.date_groups WHERE id = _group_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT count(*) INTO _answers
  FROM public.date_group_members
  WHERE group_id = _group_id AND invitation_status = 'accepted' AND preferences_submitted;

  IF _answers >= 2 AND EXISTS (SELECT 1 FROM public.date_group_locations WHERE group_id = _group_id) THEN
    _res := public.date_group_candidates(_group_id, 15);
    IF jsonb_array_length(_res) < 3 THEN
      _res := public.date_group_candidates(_group_id, 30);
    END IF;
  END IF;

  PERFORM set_config('hioutz.group_results_write', '1', true);
  UPDATE public.date_groups
  SET results = _res, results_at = CASE WHEN _res IS NULL THEN NULL ELSE now() END
  WHERE id = _group_id;
  PERFORM set_config('hioutz.group_results_write', '0', true);
  RETURN _res;
END;
$function$;

CREATE OR REPLACE FUNCTION public.recompute_date_group_results()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- A failed computation must never lose a member's answer.
  BEGIN
    PERFORM public.compute_date_group_results(NEW.group_id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'group results failed for %: %', NEW.group_id, SQLERRM;
  END;
  RETURN NULL;
END;
$function$;

CREATE TRIGGER trg_recompute_date_group_results
  AFTER UPDATE OF preferences_submitted, preferences_data, invitation_status ON public.date_group_members
  FOR EACH ROW
  WHEN (OLD.preferences_submitted IS DISTINCT FROM NEW.preferences_submitted
        OR OLD.preferences_data IS DISTINCT FROM NEW.preferences_data
        OR OLD.invitation_status IS DISTINCT FROM NEW.invitation_status)
  EXECUTE FUNCTION public.recompute_date_group_results();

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

  UPDATE public.date_group_members
  SET preferences_data = COALESCE(preferences_data, '{}'::jsonb)
        || jsonb_build_object('cuisines', to_jsonb(_c), 'vibes', to_jsonb(_v), 'venueTypes', to_jsonb(_t)),
      preferences_submitted = true,
      invitation_status = 'accepted',
      joined_at = COALESCE(joined_at, now())
  WHERE id = _member.id AND NOT preferences_submitted;
  GET DIAGNOSTICS _updated = ROW_COUNT;

  IF _updated = 0 THEN RETURN 'already_submitted'; END IF;
  RETURN 'ok';
END;
$function$;

REVOKE ALL ON FUNCTION public.protect_date_group_results() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recompute_date_group_results() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.date_group_candidates(uuid, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.compute_date_group_results(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_group_mood(uuid, text[], text[], text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.date_group_candidates(uuid, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.compute_date_group_results(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.submit_group_mood(uuid, text[], text[], text[]) TO authenticated, service_role;

INSERT INTO public.security_access_baseline (kind, role, object, reason)
SELECT 'callable_function', 'authenticated', 'submit_group_mood(uuid,text[],text[],text[])',
       'Mitglieder schicken ihre Stimmung für ein Gruppen-Date ab; prüft Mitgliedschaft selbst (20.12.2026)'
WHERE NOT EXISTS (
  SELECT 1 FROM public.security_access_baseline
  WHERE kind = 'callable_function' AND role = 'authenticated' AND object = 'submit_group_mood(uuid,text[],text[],text[])'
);