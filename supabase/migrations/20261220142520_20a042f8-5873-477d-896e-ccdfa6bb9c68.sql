CREATE TABLE public.security_access_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ran_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL,
  findings jsonb NOT NULL DEFAULT '[]'::jsonb,
  relations_checked integer NOT NULL DEFAULT 0,
  functions_checked integer NOT NULL DEFAULT 0,
  error_message text,
  notified_at timestamptz
);
CREATE INDEX security_access_checks_ran_at_idx ON public.security_access_checks (ran_at DESC);
GRANT SELECT ON public.security_access_checks TO authenticated;
GRANT ALL ON public.security_access_checks TO service_role;
ALTER TABLE public.security_access_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view access checks" ON public.security_access_checks
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE public.security_access_baseline (
  role text NOT NULL,
  kind text NOT NULL,
  object text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role, kind, object)
);
GRANT SELECT ON public.security_access_baseline TO authenticated;
GRANT ALL ON public.security_access_baseline TO service_role;
ALTER TABLE public.security_access_baseline ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view access baseline" ON public.security_access_baseline
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Collects everything a stranger (not signed in / signed in without any role or data) can reach.
-- Must stay SECURITY INVOKER: it switches roles, which a SECURITY DEFINER function cannot do.
CREATE OR REPLACE FUNCTION public.collect_access_exposure()
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  r record;
  v_role text;
  v_visible boolean;
  v_out jsonb := '[]'::jsonb;
  v_rel integer := 0;
  v_fn integer := 0;
  v_probe uuid := gen_random_uuid();
  v_claims text;
BEGIN
  FOREACH v_role IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF v_role = 'anon' THEN
      v_claims := '{"role":"anon"}';
    ELSE
      v_claims := json_build_object('role','authenticated','sub',v_probe::text,'aal','aal1')::text;
    END IF;

    -- 1) Behaviour: can a stranger actually read rows?
    FOR r IN
      SELECT c.oid, c.relname
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m')
        AND c.relname NOT IN ('security_access_checks','security_access_baseline')
        AND (has_table_privilege(v_role, c.oid, 'SELECT') OR has_any_column_privilege(v_role, c.oid, 'SELECT'))
      ORDER BY c.relname
    LOOP
      v_rel := v_rel + 1;
      v_visible := false;
      PERFORM set_config('request.jwt.claims', v_claims, true);
      PERFORM set_config('request.jwt.claim.sub', CASE WHEN v_role = 'anon' THEN '' ELSE v_probe::text END, true);
      PERFORM set_config('request.jwt.claim.role', v_role, true);
      PERFORM set_config('role', v_role, true);
      BEGIN
        EXECUTE format('SELECT EXISTS (SELECT 1 FROM public.%I)', r.relname) INTO v_visible;
      EXCEPTION WHEN OTHERS THEN
        v_visible := false;
      END;
      PERFORM set_config('role', 'none', true);
      IF v_visible THEN
        v_out := v_out || jsonb_build_object('role', v_role, 'kind', 'readable_rows', 'object', r.relname);
      END IF;
    END LOOP;
    PERFORM set_config('request.jwt.claims', '', true);
    PERFORM set_config('request.jwt.claim.sub', '', true);
    PERFORM set_config('request.jwt.claim.role', '', true);

    -- 2) Structure: read rules that let everyone in (also catches still-empty tables)
    FOR r IN
      SELECT c.relname, p.polname
      FROM pg_policy p
      JOIN pg_class c ON c.oid = p.polrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND p.polpermissive AND p.polcmd IN ('r','*')
        AND coalesce(pg_get_expr(p.polqual, p.polrelid), 'true') = 'true'
        AND (p.polroles = '{0}'::oid[] OR (SELECT oid FROM pg_roles WHERE rolname = v_role) = ANY (p.polroles))
        AND has_table_privilege(v_role, c.oid, 'SELECT')
    LOOP
      v_out := v_out || jsonb_build_object('role', v_role, 'kind', 'open_read_rule', 'object', r.relname || ' / ' || r.polname);
    END LOOP;

    -- 3) Structure: tables reachable without row protection
    FOR r IN
      SELECT c.relname
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p') AND NOT c.relrowsecurity
        AND has_table_privilege(v_role, c.oid, 'SELECT,INSERT,UPDATE,DELETE')
    LOOP
      v_out := v_out || jsonb_build_object('role', v_role, 'kind', 'no_row_protection', 'object', r.relname);
    END LOOP;

    -- 4) Structure: server functions this role may call
    FOR r IN
      SELECT p.oid::regprocedure::text AS sig
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.prokind = 'f'
        AND p.prorettype <> 'trigger'::regtype
        AND has_function_privilege(v_role, p.oid, 'EXECUTE')
        AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e')
    LOOP
      v_fn := v_fn + 1;
      v_out := v_out || jsonb_build_object('role', v_role, 'kind', 'callable_function', 'object', r.sig);
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object('exposure', v_out, 'relations_checked', v_rel, 'functions_checked', v_fn);
END;
$$;
REVOKE ALL ON FUNCTION public.collect_access_exposure() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collect_access_exposure() TO service_role;