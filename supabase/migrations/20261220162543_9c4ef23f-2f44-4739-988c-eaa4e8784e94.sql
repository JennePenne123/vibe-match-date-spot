
CREATE OR REPLACE FUNCTION public.date_link_pick_labels(_pick text)
RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _pick
    -- food
    WHEN 'italian' THEN ARRAY['italian','pizza','italian pizza','pasta','italian-restaurant','pizza-place']
    WHEN 'japanese' THEN ARRAY['japanese','sushi','ramen']
    WHEN 'mexican' THEN ARRAY['mexican','tex-mex','tacos']
    WHEN 'french' THEN ARRAY['french','crepe','bistro','tarte flambee','french-restaurant']
    WHEN 'indian' THEN ARRAY['indian','curry','south indian','nepalese','pakistani','sri lankan']
    WHEN 'mediterranean' THEN ARRAY['mediterranean','greek','spanish','tapas','turkish','lebanese','portuguese','mediterranean-restaurant','greek-restaurant']
    WHEN 'american' THEN ARRAY['american','burger','steak house','steakhouse','steak','barbecue','diner','burger-restaurant']
    WHEN 'thai' THEN ARRAY['thai']
    WHEN 'chinese' THEN ARRAY['chinese','cantonese','hotpot','noodle','taiwanese']
    WHEN 'korean' THEN ARRAY['korean']
    -- culture
    WHEN 'museum' THEN ARRAY['museum','exhibition','planetarium']
    WHEN 'gallery' THEN ARRAY['gallery','arts centre','art-gallery']
    WHEN 'theater_venue' THEN ARRAY['theater','theatre']
    WHEN 'cinema' THEN ARRAY['cinema','kino']
    WHEN 'concert_hall' THEN ARRAY['concert hall']
    WHEN 'cultural_event' THEN ARRAY['events venue','arts centre','events']
    -- activity / sport
    WHEN 'bowling' THEN ARRAY['bowling']
    WHEN 'mini_golf' THEN ARRAY['mini golf','minigolf']
    WHEN 'escape_room' THEN ARRAY['escape room']
    WHEN 'arcade' THEN ARRAY['arcade']
    WHEN 'climbing' THEN ARRAY['climbing','klettern']
    WHEN 'bouldering' THEN ARRAY['climbing','klettern']
    WHEN 'go_kart' THEN ARRAY['go kart','go-kart','kart','karting']
    WHEN 'paintball' THEN ARRAY['paintball']
    WHEN 'laser_tag' THEN ARRAY['laser tag','lasertag']
    WHEN 'trampoline_park' THEN ARRAY['trampoline park','trampolin']
    WHEN 'billiards' THEN ARRAY['billiards']
    -- nightlife
    WHEN 'cocktail_bar' THEN ARRAY['bar','cocktail bar','cocktails']
    WHEN 'pub' THEN ARRAY['pub','biergarten','pub sport']
    WHEN 'nightclub' THEN ARRAY['nightclub']
    WHEN 'live_music' THEN ARRAY['live music','concert hall']
    WHEN 'karaoke' THEN ARRAY['karaoke']
    WHEN 'comedy_club' THEN ARRAY['comedy','comedy club']
    -- wellness
    WHEN 'spa_wellness' THEN ARRAY['spa & wellness','bath','wellness']
    WHEN 'sauna' THEN ARRAY['sauna','bath']
    WHEN 'thermal_bath' THEN ARRAY['bath','water park','aquapark']
    WHEN 'yoga_studio' THEN ARRAY['yoga','pilates']
    WHEN 'massage' THEN ARRAY['massage']
    -- outdoor
    WHEN 'park' THEN ARRAY['park','common']
    WHEN 'beach' THEN ARRAY['beach']
    WHEN 'viewpoint' THEN ARRAY['viewpoint']
    WHEN 'nature_reserve' THEN ARRAY['nature reserve']
    WHEN 'garden' THEN ARRAY['garden']
    WHEN 'marina' THEN ARRAY['marina']
    ELSE ARRAY[replace(_pick, '_', ' ')]
  END;
$$;

CREATE OR REPLACE FUNCTION public.date_link_vibe_tags(_vibe text)
RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _vibe
    WHEN 'romantic' THEN ARRAY['romantic','cozy','gemütlich','fine dining','quiet','scenic','waterfront','wine']
    WHEN 'casual' THEN ARRAY['casual','cafe','brunch','daytime','relaxing','social']
    WHEN 'outdoor' THEN ARRAY['outdoor','outdoor seating','terrasse','biergarten','nature','park','waterfront']
    WHEN 'nightlife' THEN ARRAY['nightlife','evening','late night','party','drinks','bar']
    WHEN 'cultural' THEN ARRAY['cultural','arts-entertainment','museum','art','kunst','historic','sightseeing']
    WHEN 'adventurous' THEN ARRAY['active','fun','exotic','sport','trendy','lively']
    ELSE ARRAY[]::text[]
  END;
$$;

CREATE OR REPLACE FUNCTION public.date_link_venue_in_category(_category text, _cuisine text, _tags text[])
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _category
    WHEN 'culture' THEN c = ANY (ARRAY['museum','gallery','theater','cinema','arts centre','exhibition','planetarium','concert hall','historic','attraction'])
    WHEN 'activity' THEN c = ANY (ARRAY['bowling','mini golf','escape room','arcade','climbing','swimming','water park','theme park','zoo','aquarium','ice rink','laser tag','trampoline park','archery','horse riding','dance','cooking school','paintball','watersport','spa & wellness'])
    WHEN 'nightlife' THEN c = ANY (ARRAY['bar','pub','nightclub','biergarten','casino','karaoke','pub sport','wine'])
    WHEN 'wellness' THEN c = ANY (ARRAY['spa & wellness','massage','bath','yoga','pilates','swimming','water park'])
    WHEN 'outdoor' THEN c = ANY (ARRAY['park','garden','viewpoint','nature reserve','picnic site','marina','beach','common'])
    WHEN 'sport_action' THEN c = ANY (ARRAY['climbing','laser tag','trampoline park','paintball','archery','skateboarding','ice rink','bowling','watersport','mini golf','arcade'])
         OR COALESCE(_tags, '{}') && ARRAY['billiards','kart','go-kart','karting']
    ELSE -- food
      c <> '' AND NOT c = ANY (ARRAY[
        'park','fitness','attraction','museum','garden','viewpoint','massage','nature reserve','gallery','theater','library',
        'nightclub','events venue','arts centre','picnic site','climbing','marina','horse riding','cinema','dance',
        'spa & wellness','mini golf','swimming','beach','water park','historic','escape room','casino','zoo','common',
        'bowling','arcade','skateboarding','bath','pub sport','archery','theme park','yoga','ice rink','laser tag',
        'trampoline park','watersport','exhibition','paintball','planetarium','karaoke','aquarium','concert hall',
        'cooking school','pilates','bar','pub',
        'fast food','bakery','deli','food court','canteen','cafetaria'])
  END
  FROM (SELECT lower(COALESCE(_cuisine, '')) AS c) x;
$$;

CREATE OR REPLACE FUNCTION public.date_link_candidates(_link_id uuid, _radius_km numeric)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l public.date_links%ROWTYPE;
  c_picks text[]; g_picks text[]; c_vibes text[]; g_vibes text[];
  lat_d numeric; lng_d numeric; _res jsonb;
BEGIN
  SELECT * INTO l FROM public.date_links WHERE id = _link_id;
  IF NOT FOUND OR l.latitude IS NULL OR l.longitude IS NULL THEN RETURN '[]'::jsonb; END IF;

  c_picks := ARRAY(SELECT jsonb_array_elements_text(COALESCE(l.creator_mood->'cuisines','[]'::jsonb) || COALESCE(l.creator_mood->'venueTypes','[]'::jsonb)));
  g_picks := ARRAY(SELECT jsonb_array_elements_text(COALESCE(l.guest_mood->'cuisines','[]'::jsonb) || COALESCE(l.guest_mood->'venueTypes','[]'::jsonb)));
  c_vibes := ARRAY(SELECT jsonb_array_elements_text(COALESCE(l.creator_mood->'vibes','[]'::jsonb)));
  g_vibes := ARRAY(SELECT jsonb_array_elements_text(COALESCE(l.guest_mood->'vibes','[]'::jsonb)));
  lat_d := _radius_km / 111.0;
  lng_d := _radius_km / (111.0 * GREATEST(cos(radians(l.latitude::float8)), 0.1));

  WITH cand AS (
    SELECT v.id, btrim(v.name) AS name, v.cuisine_type, v.rating,
      NULLIF(NULLIF(btrim(COALESCE(v.address, '')), ''), 'Address not available') AS address,
      COALESCE(
        CASE WHEN jsonb_typeof(v.photos) = 'array' THEN v.photos->0->>'url' END,
        v.image_url
      ) AS img,
      lower(COALESCE(v.cuisine_type, '')) AS c,
      COALESCE(v.tags, '{}') AS t,
      6371 * 2 * asin(sqrt(
        power(sin(radians((v.latitude - l.latitude)::float8) / 2), 2) +
        cos(radians(l.latitude::float8)) * cos(radians(v.latitude::float8)) *
        power(sin(radians((v.longitude - l.longitude)::float8) / 2), 2)
      )) AS km
    FROM public.venues v
    WHERE v.is_active
      AND v.latitude BETWEEN l.latitude - lat_d AND l.latitude + lat_d
      AND v.longitude BETWEEN l.longitude - lng_d AND l.longitude + lng_d
      AND COALESCE(btrim(v.name), '') <> ''
      AND public.date_link_venue_in_category(l.category, v.cuisine_type, v.tags)
      AND NOT COALESCE(v.tags, '{}') && ARRAY['grocery','supermarket','convenience-store','gas-station','food-delivery','catering','supermarkt','tankstelle','food-grocery','pharmacy']
      AND v.name !~* '(^|\W)(netto|aldi|lidl|rewe|edeka|penny|kaufland|rossmann|lieferando|mcdonald|burger king|subway|kfc|tankstelle)(\W|$)'
  ), m AS (
    SELECT cand.*,
      ARRAY(SELECT p FROM unnest(c_picks) p WHERE cand.c = ANY (public.date_link_pick_labels(p)) OR cand.t && public.date_link_pick_labels(p)) AS cm,
      ARRAY(SELECT p FROM unnest(g_picks) p WHERE cand.c = ANY (public.date_link_pick_labels(p)) OR cand.t && public.date_link_pick_labels(p)) AS gm,
      ARRAY(SELECT x FROM unnest(c_vibes) x WHERE cand.t && public.date_link_vibe_tags(x)) AS cv,
      ARRAY(SELECT x FROM unnest(g_vibes) x WHERE cand.t && public.date_link_vibe_tags(x)) AS gv
    FROM cand
    WHERE cand.km <= _radius_km
  ), s AS (
    SELECT m.*,
      ARRAY(SELECT p FROM unnest(m.cm) p WHERE p = ANY (m.gm)) AS both_picks,
      ARRAY(SELECT x FROM unnest(m.cv) x WHERE x = ANY (m.gv)) AS both_vibes
    FROM m
  ), p AS (
    SELECT s.*,
      CASE WHEN cardinality(s.both_picks) > 0 THEN 0
           WHEN cardinality(s.cm) + cardinality(s.gm) > 0 THEN 1 ELSE 2 END AS tier,
      CASE WHEN cardinality(s.both_picks) > 0 THEN 'both:' || s.both_picks[1]
           WHEN cardinality(s.cm) > 0 THEN 'creator:' || s.cm[1]
           WHEN cardinality(s.gm) > 0 THEN 'guest:' || s.gm[1]
           ELSE 'none' END AS grp,
      (CASE WHEN cardinality(s.both_picks) > 0 THEN 40
            WHEN cardinality(s.cm) + cardinality(s.gm) > 0 THEN 22 ELSE 0 END
       + LEAST(cardinality(s.both_vibes), 2) * 6
       + LEAST(cardinality(s.cv) + cardinality(s.gv) - 2 * cardinality(s.both_vibes), 2) * 3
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
        'who', CASE WHEN top.tier = 0 THEN 'both' WHEN top.tier = 1 THEN 'one' ELSE 'none' END,
        'picks', to_jsonb(CASE WHEN top.tier = 0 THEN top.both_picks
                               ELSE ARRAY(SELECT DISTINCT x FROM unnest(top.cm || top.gm) x) END),
        'vibes', to_jsonb(ARRAY(SELECT DISTINCT x FROM unnest(top.cv || top.gv) x))
      )
    )) ORDER BY top.tier, top.rn, top.points DESC, top.id)
  INTO _res FROM top;

  RETURN COALESCE(_res, '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.compute_date_link_results(_link_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _res jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.date_links WHERE id = _link_id AND guest_submitted_at IS NOT NULL) THEN
    RETURN NULL;
  END IF;
  _res := public.date_link_candidates(_link_id, 15);
  IF jsonb_array_length(_res) < 3 THEN
    _res := public.date_link_candidates(_link_id, 30);
  END IF;
  UPDATE public.date_links
  SET results = _res, results_at = now()
  WHERE id = _link_id AND results IS NULL;
  RETURN _res;
END;
$$;

REVOKE ALL ON FUNCTION public.date_link_pick_labels(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.date_link_vibe_tags(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.date_link_venue_in_category(text, text, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.date_link_candidates(uuid, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.compute_date_link_results(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.date_link_pick_labels(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.date_link_vibe_tags(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.date_link_venue_in_category(text, text, text[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.date_link_candidates(uuid, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.compute_date_link_results(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.submit_date_link_mood(_token text, _guest_name text, _cuisines text[], _vibes text[], _venue_types text[])
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _link public.date_links%ROWTYPE;
  _name text := NULLIF(btrim(COALESCE(_guest_name, '')), '');
  _c text[] := COALESCE(_cuisines, '{}');
  _v text[] := COALESCE(_vibes, '{}');
  _t text[] := COALESCE(_venue_types, '{}');
  _updated integer;
BEGIN
  IF _token IS NULL OR length(_token) NOT BETWEEN 16 AND 64 THEN
    RETURN 'not_found';
  END IF;

  IF (_name IS NOT NULL AND length(_name) > 40)
     OR cardinality(_c) > 12 OR cardinality(_v) > 12 OR cardinality(_t) > 12
     OR EXISTS (
       SELECT 1 FROM unnest(_c || _v || _t) AS x
       WHERE x IS NULL OR x !~ '^[a-z_]{1,40}$'
     ) THEN
    RETURN 'invalid';
  END IF;

  SELECT * INTO _link FROM public.date_links WHERE token = _token;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  IF auth.uid() IS NOT NULL AND auth.uid() = _link.creator_id THEN RETURN 'own_link'; END IF;
  IF _link.expires_at <= now() THEN RETURN 'expired'; END IF;
  IF _link.guest_submitted_at IS NOT NULL THEN RETURN 'already_submitted'; END IF;

  UPDATE public.date_links
  SET guest_name = _name,
      guest_mood = jsonb_build_object('cuisines', to_jsonb(_c), 'vibes', to_jsonb(_v), 'venueTypes', to_jsonb(_t)),
      guest_submitted_at = now()
  WHERE token = _token
    AND guest_submitted_at IS NULL
    AND expires_at > now();
  GET DIAGNOSTICS _updated = ROW_COUNT;

  IF _updated = 0 THEN RETURN 'already_submitted'; END IF;

  -- Work out the shared suggestions right away, so both people see them
  -- without the creator having to open the app. A failure here must never
  -- lose the answer: the creator's device then works them out as before.
  BEGIN
    PERFORM public.compute_date_link_results(_link.id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'date link results failed for %: %', _link.id, SQLERRM;
  END;

  RETURN 'ok';
END;
$function$;

-- Links whose date already answered but which never got suggestions.
DO $$
DECLARE _id uuid;
BEGIN
  FOR _id IN
    SELECT id FROM public.date_links
    WHERE guest_submitted_at IS NOT NULL AND results IS NULL AND expires_at > now()
  LOOP
    BEGIN
      PERFORM public.compute_date_link_results(_id);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'date link backfill failed for %: %', _id, SQLERRM;
    END;
  END LOOP;
END $$;
