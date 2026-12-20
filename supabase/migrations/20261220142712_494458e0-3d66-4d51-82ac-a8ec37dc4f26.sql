CREATE OR REPLACE FUNCTION public.collect_access_exposure()
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  r record;
  v_role text;
  v_visible boolean;
  v_answers boolean;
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
    PERFORM set_config('request.jwt.claims', v_claims, true);
    PERFORM set_config('request.jwt.claim.sub', CASE WHEN v_role = 'anon' THEN '' ELSE v_probe::text END, true);
    PERFORM set_config('request.jwt.claim.role', v_role, true);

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

    -- 2) Behaviour: do admin-guarded read functions answer a stranger?
    --    Only STABLE functions callable without arguments, so the probe cannot change data.
    FOR r IN
      SELECT p.oid::regprocedure::text AS sig, p.proname
      FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.prokind = 'f' AND p.provolatile IN ('s','i')
        AND p.prorettype <> 'trigger'::regtype
        AND p.pronargs - p.pronargdefaults = 0
        AND p.prosrc ~* '(has_role|verify_admin_access|is_admin_owner|get_admin_role)'
        AND has_function_privilege(v_role, p.oid, 'EXECUTE')
        AND p.proname NOT IN ('collect_access_exposure','run_access_audit')
    LOOP
      v_answers := false;
      PERFORM set_config('role', v_role, true);
      BEGIN
        EXECUTE format(
          'SELECT EXISTS (SELECT 1 FROM (SELECT public.%I() AS v) s WHERE (s.v)::text IS NOT NULL AND (s.v)::text NOT IN (''false'',''f''))',
          r.proname) INTO v_answers;
      EXCEPTION WHEN OTHERS THEN
        v_answers := false;
      END;
      PERFORM set_config('role', 'none', true);
      IF v_answers THEN
        v_out := v_out || jsonb_build_object('role', v_role, 'kind', 'admin_function_answers', 'object', r.sig);
      END IF;
    END LOOP;

    PERFORM set_config('request.jwt.claims', '', true);
    PERFORM set_config('request.jwt.claim.sub', '', true);
    PERFORM set_config('request.jwt.claim.role', '', true);

    -- 3) Structure: read rules that let everyone in (also catches still-empty tables)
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

    -- 4) Structure: tables reachable without row protection
    FOR r IN
      SELECT c.relname
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p') AND NOT c.relrowsecurity
        AND has_table_privilege(v_role, c.oid, 'SELECT,INSERT,UPDATE,DELETE')
    LOOP
      v_out := v_out || jsonb_build_object('role', v_role, 'kind', 'no_row_protection', 'object', r.relname);
    END LOOP;

    -- 5) Structure: server functions this role may call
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

-- Daily entry point (pg_cron). Compares today's exposure with the approved baseline.
CREATE OR REPLACE FUNCTION public.run_access_audit()
RETURNS uuid
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  j jsonb;
  v_find jsonb := '[]'::jsonb;
  v_status text;
  v_err text;
  v_id uuid;
BEGIN
  BEGIN
    j := public.collect_access_exposure();
    SELECT coalesce(jsonb_agg(e), '[]'::jsonb) INTO v_find
    FROM jsonb_array_elements(j->'exposure') e
    WHERE e->>'kind' = 'admin_function_answers'
       OR NOT EXISTS (
         SELECT 1 FROM public.security_access_baseline b
         WHERE b.role = e->>'role' AND b.kind = e->>'kind' AND b.object = e->>'object');
    v_status := CASE WHEN jsonb_array_length(v_find) > 0 THEN 'alert' ELSE 'ok' END;
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('role', 'none', true);
    v_status := 'error';
    v_err := SQLERRM;
    v_find := '[]'::jsonb;
  END;

  INSERT INTO public.security_access_checks (status, findings, relations_checked, functions_checked, error_message)
  VALUES (v_status, v_find, coalesce((j->>'relations_checked')::int, 0), coalesce((j->>'functions_checked')::int, 0), v_err)
  RETURNING id INTO v_id;

  IF v_status <> 'ok' THEN
    BEGIN
      PERFORM net.http_post(
        url := 'https://dfjwubatslzblagthbdw.supabase.co/functions/v1/security-alert',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-token', (SELECT cron_token FROM public.venue_import_control WHERE id)),
        body := jsonb_build_object('check_id', v_id),
        timeout_milliseconds := 30000);
    EXCEPTION WHEN OTHERS THEN
      UPDATE public.security_access_checks
      SET error_message = coalesce(error_message || ' | ', '') || 'alert not sent: ' || SQLERRM
      WHERE id = v_id;
    END;
  END IF;

  DELETE FROM public.security_access_checks WHERE ran_at < now() - interval '180 days';
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.run_access_audit() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.run_access_audit() TO service_role;

DROP POLICY "Admins can view access checks" ON public.security_access_checks;
CREATE POLICY "Admins can view access checks" ON public.security_access_checks
  FOR SELECT TO authenticated USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
DROP POLICY "Admins can view access baseline" ON public.security_access_baseline;
CREATE POLICY "Admins can view access baseline" ON public.security_access_baseline
  FOR SELECT TO authenticated USING (public.has_role((SELECT auth.uid()), 'admin'::public.app_role));