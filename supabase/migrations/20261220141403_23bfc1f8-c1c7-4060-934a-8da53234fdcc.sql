-- Feature flags: direct reads only for admins; everyone else goes through a function
-- that never returns private metadata (preview token, internal notes).
DROP POLICY IF EXISTS "Authenticated can read feature flags" ON public.feature_flags;

CREATE POLICY "Admins can read feature flags"
ON public.feature_flags
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.get_feature_flag(_flag_key text, _preview_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _flag public.feature_flags%ROWTYPE;
  _expected text;
  _bypass boolean := false;
  _public_meta jsonb := '{}'::jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('enabled', false, 'preview_bypass', false, 'metadata', '{}'::jsonb);
  END IF;

  SELECT * INTO _flag FROM public.feature_flags WHERE flag_key = _flag_key;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('enabled', false, 'preview_bypass', false, 'metadata', '{}'::jsonb);
  END IF;

  _expected := _flag.metadata ->> 'preview_token';
  IF _preview_token IS NOT NULL AND _expected IS NOT NULL AND length(_expected) > 0
     AND _preview_token = _expected THEN
    _bypass := true;
  END IF;

  -- Only allowlisted, display-only keys leave the database, and only once the
  -- feature is switched on or the caller presented the valid preview token.
  IF _flag.enabled OR _bypass THEN
    SELECT COALESCE(jsonb_object_agg(key, value), '{}'::jsonb)
      INTO _public_meta
      FROM jsonb_each(COALESCE(_flag.metadata, '{}'::jsonb))
     WHERE key IN ('pricing', 'standard_pricing');
  END IF;

  RETURN jsonb_build_object(
    'enabled', _flag.enabled,
    'preview_bypass', _bypass,
    'metadata', _public_meta
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_feature_flag(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_feature_flag(text, text) TO authenticated, service_role;