CREATE TABLE public.date_links (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  token text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  creator_id uuid NOT NULL,
  creator_name text NOT NULL CHECK (length(creator_name) BETWEEN 1 AND 40),
  category text NOT NULL CHECK (category IN ('food','culture','activity','nightlife','wellness','outdoor','sport_action')),
  area_label text CHECK (area_label IS NULL OR length(area_label) <= 120),
  latitude numeric NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude numeric NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  creator_mood jsonb NOT NULL DEFAULT '{}'::jsonb,
  guest_name text CHECK (guest_name IS NULL OR length(guest_name) <= 40),
  guest_mood jsonb,
  guest_submitted_at timestamptz,
  results jsonb,
  results_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_date_links_creator ON public.date_links (creator_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.date_links TO authenticated;
GRANT ALL ON public.date_links TO service_role;

ALTER TABLE public.date_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Creators can view their date links"
  ON public.date_links FOR SELECT TO authenticated
  USING (creator_id = auth.uid());

CREATE POLICY "Creators can create date links"
  ON public.date_links FOR INSERT TO authenticated
  WITH CHECK (creator_id = auth.uid());

CREATE POLICY "Creators can update their date links"
  ON public.date_links FOR UPDATE TO authenticated
  USING (creator_id = auth.uid())
  WITH CHECK (creator_id = auth.uid());

CREATE POLICY "Creators can delete their date links"
  ON public.date_links FOR DELETE TO authenticated
  USING (creator_id = auth.uid());

CREATE TRIGGER trg_date_links_updated_at
  BEFORE UPDATE ON public.date_links
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Public read by token: only the fields the invited person needs.
CREATE OR REPLACE FUNCTION public.get_date_link(_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'token', l.token,
    'creator_name', l.creator_name,
    'category', l.category,
    'area_label', l.area_label,
    'guest_name', l.guest_name,
    'guest_submitted', l.guest_submitted_at IS NOT NULL,
    'results', l.results,
    'expires_at', l.expires_at,
    'expired', l.expires_at <= now(),
    'is_creator', (auth.uid() IS NOT NULL AND auth.uid() = l.creator_id),
    'creator_mood', CASE WHEN auth.uid() = l.creator_id OR l.guest_submitted_at IS NOT NULL THEN l.creator_mood END,
    'guest_mood', CASE WHEN auth.uid() = l.creator_id OR l.guest_submitted_at IS NOT NULL THEN l.guest_mood END,
    'latitude', CASE WHEN auth.uid() = l.creator_id THEN l.latitude END,
    'longitude', CASE WHEN auth.uid() = l.creator_id THEN l.longitude END
  )
  FROM public.date_links l
  WHERE l.token = _token
    AND length(_token) BETWEEN 16 AND 64;
$$;

REVOKE ALL ON FUNCTION public.get_date_link(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_date_link(text) TO anon, authenticated;

-- The invited person submits their mood exactly once.
CREATE OR REPLACE FUNCTION public.submit_date_link_mood(
  _token text,
  _guest_name text,
  _cuisines text[],
  _vibes text[],
  _venue_types text[]
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.submit_date_link_mood(text, text, text[], text[], text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_date_link_mood(text, text, text[], text[], text[]) TO anon, authenticated;