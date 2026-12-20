-- 1) Points: server-defined amounts, one award per occasion
CREATE TABLE public.user_point_awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  source text NOT NULL,
  award_key text NOT NULL,
  points integer NOT NULL,
  xp integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, source, award_key)
);
GRANT SELECT ON public.user_point_awards TO authenticated;
GRANT ALL ON public.user_point_awards TO service_role;
ALTER TABLE public.user_point_awards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own point awards" ON public.user_point_awards
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.award_points_for_action(_source text, _ref uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  v_points integer;
  v_xp integer;
  v_key text;
  v_rows integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  CASE _source
    WHEN 'profile_complete' THEN v_points := 10; v_xp := 20; v_key := 'once';
    WHEN 'preferences_set' THEN v_points := 8; v_xp := 15; v_key := 'once';
    WHEN 'mood_checkin' THEN v_points := 2; v_xp := 5; v_key := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD');
    WHEN 'date_planned' THEN
      v_points := 5; v_xp := 10;
      IF _ref IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.date_invitations WHERE id = _ref AND sender_id = uid
      ) THEN
        RETURN jsonb_build_object('awarded', false, 'reason', 'not_eligible');
      END IF;
      v_key := _ref::text;
    WHEN 'date_accepted' THEN
      v_points := 3; v_xp := 5;
      IF _ref IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.date_invitations WHERE id = _ref AND recipient_id = uid AND status = 'accepted'
      ) THEN
        RETURN jsonb_build_object('awarded', false, 'reason', 'not_eligible');
      END IF;
      v_key := _ref::text;
    ELSE
      RAISE EXCEPTION 'Unknown point source';
  END CASE;

  INSERT INTO public.user_point_awards (user_id, source, award_key, points, xp)
  VALUES (uid, _source, v_key, v_points, v_xp)
  ON CONFLICT (user_id, source, award_key) DO NOTHING;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows = 0 THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'already_awarded');
  END IF;

  UPDATE public.user_points
  SET total_points = total_points + v_points,
      lifetime_xp = lifetime_xp + v_xp,
      level = CASE
        WHEN (lifetime_xp + v_xp) >= 120000 THEN 7
        WHEN (lifetime_xp + v_xp) >= 65000 THEN 6
        WHEN (lifetime_xp + v_xp) >= 35000 THEN 5
        WHEN (lifetime_xp + v_xp) >= 15000 THEN 4
        WHEN (lifetime_xp + v_xp) >= 6000 THEN 3
        WHEN (lifetime_xp + v_xp) >= 1500 THEN 2
        ELSE 1
      END,
      updated_at = now()
  WHERE user_id = uid;

  RETURN jsonb_build_object('awarded', true, 'points', v_points, 'xp', v_xp);
END;
$$;
REVOKE ALL ON FUNCTION public.award_points_for_action(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.award_points_for_action(text, uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.award_user_points(uuid, integer, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.award_user_points(uuid, integer, jsonb, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_user_streak(uuid, integer, timestamptz) FROM PUBLIC, anon, authenticated;

-- 2) Partner profiles: privileged fields cannot be chosen on insert
CREATE OR REPLACE FUNCTION public.protect_partner_profile_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  NEW.membership_tier := 'free';
  NEW.membership_valid_until := NULL;
  NEW.is_founding_partner := false;
  NEW.founding_partner_claimed_at := NULL;
  NEW.paid_pro_since := NULL;
  NEW.loyalty_bonus_awarded := false;
  NEW.loyalty_bonus_awarded_at := NULL;
  NEW.loyalty_bonus_months := 0;
  NEW.network_discount_value := 15;
  IF NEW.verification_status NOT IN ('unverified', 'pending_review') THEN
    NEW.verification_status := 'unverified';
  END IF;
  NEW.verified_at := NULL;
  NEW.tax_id_verified := false;
  NEW.address_verified := false;
  NEW.is_dehoga_member := false;
  NEW.dehoga_verified_at := NULL;
  NEW.dehoga_verification_method := NULL;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_partner_fields_insert BEFORE INSERT ON public.partner_profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_partner_profile_insert();

-- 3) Referrals are written by the server only
DROP POLICY IF EXISTS "System can update referrals" ON public.referrals;
DROP POLICY IF EXISTS "Users can create referrals" ON public.referrals;

-- 4) Error reports follow the admin team permission (owner, tech, support)
CREATE OR REPLACE FUNCTION public.can_view_error_logs()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
     AND EXISTS (SELECT 1 FROM public.admin_team WHERE user_id = auth.uid() AND admin_role IN ('owner', 'tech', 'support'));
$$;
REVOKE ALL ON FUNCTION public.can_view_error_logs() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_error_logs() TO authenticated, service_role;

DROP POLICY "Admins can view error logs" ON public.error_logs;
DROP POLICY "Admins can update error logs" ON public.error_logs;
DROP POLICY "Admins can delete error logs" ON public.error_logs;
CREATE POLICY "Permitted admins can view error logs" ON public.error_logs
  FOR SELECT TO authenticated USING (public.can_view_error_logs());
CREATE POLICY "Permitted admins can update error logs" ON public.error_logs
  FOR UPDATE TO authenticated USING (public.can_view_error_logs()) WITH CHECK (public.can_view_error_logs());
CREATE POLICY "Permitted admins can delete error logs" ON public.error_logs
  FOR DELETE TO authenticated USING (public.can_view_error_logs());

-- 5) Groups: declined invitees lose access
CREATE OR REPLACE FUNCTION public.is_group_participant(_group_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.date_group_members m
    WHERE m.group_id = _group_id AND m.user_id = _user_id AND m.invitation_status <> 'declined'
  );
$$;
REVOKE ALL ON FUNCTION public.is_group_participant(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_group_participant(uuid, uuid) TO authenticated, service_role;

DROP POLICY "Members can view group members" ON public.date_group_members;
CREATE POLICY "Members can view group members" ON public.date_group_members
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_group_participant(group_id, (SELECT auth.uid())));
DROP POLICY "Members can view their groups" ON public.date_groups;
CREATE POLICY "Members can view their groups" ON public.date_groups
  FOR SELECT TO authenticated
  USING (creator_id = (SELECT auth.uid()) OR public.is_group_participant(id, (SELECT auth.uid())));

-- 6) Browser-reported usage rows never count towards the spending limit
CREATE OR REPLACE FUNCTION public.mark_client_api_usage()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.created_at := now();
    NEW.estimated_cost := GREATEST(COALESCE(NEW.estimated_cost, 0), 0);
    NEW.request_metadata := COALESCE(NEW.request_metadata, '{}'::jsonb) || jsonb_build_object('client_reported', true);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER mark_client_api_usage BEFORE INSERT ON public.api_usage_logs
  FOR EACH ROW EXECUTE FUNCTION public.mark_client_api_usage();

CREATE OR REPLACE FUNCTION public.get_api_monthly_spend(_api_name text)
RETURNS numeric
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(SUM(GREATEST(estimated_cost, 0)), 0)
  FROM public.api_usage_logs
  WHERE api_name = _api_name
    AND created_at >= date_trunc('month', now())
    AND COALESCE(request_metadata->>'client_reported', 'false') <> 'true';
$function$;

-- 7) Expired date links show their content to the creator only
CREATE OR REPLACE FUNCTION public.get_date_link(_token text)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'token', l.token,
    'creator_name', l.creator_name,
    'category', l.category,
    'area_label', l.area_label,
    'guest_name', CASE WHEN l.expires_at > now() OR auth.uid() = l.creator_id THEN l.guest_name END,
    'guest_submitted', l.guest_submitted_at IS NOT NULL,
    'results', CASE WHEN l.expires_at > now() OR auth.uid() = l.creator_id THEN l.results END,
    'expires_at', l.expires_at,
    'expired', l.expires_at <= now(),
    'is_creator', (auth.uid() IS NOT NULL AND auth.uid() = l.creator_id),
    'creator_mood', CASE WHEN auth.uid() = l.creator_id OR (l.guest_submitted_at IS NOT NULL AND l.expires_at > now()) THEN l.creator_mood END,
    'guest_mood', CASE WHEN auth.uid() = l.creator_id OR (l.guest_submitted_at IS NOT NULL AND l.expires_at > now()) THEN l.guest_mood END,
    'latitude', CASE WHEN auth.uid() = l.creator_id THEN l.latitude END,
    'longitude', CASE WHEN auth.uid() = l.creator_id THEN l.longitude END
  )
  FROM public.date_links l
  WHERE l.token = _token
    AND length(_token) BETWEEN 16 AND 64;
$function$;

-- 8) Role lookups: own role, or any role for admins and the server
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  ) AND (
    auth.uid() IS NULL
    OR _user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
  );
$function$;

-- 9) Only the invited person can accept
CREATE OR REPLACE FUNCTION public.enforce_recipient_accepts()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_recipient uuid;
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF NEW.status = 'accepted' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'accepted') THEN
    v_recipient := CASE TG_TABLE_NAME WHEN 'friendships' THEN (to_jsonb(NEW)->>'friend_id')::uuid
                                      ELSE (to_jsonb(NEW)->>'recipient_id')::uuid END;
    IF TG_OP = 'INSERT' OR auth.uid() IS DISTINCT FROM v_recipient THEN
      RAISE EXCEPTION 'Only the invited person can accept';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER enforce_recipient_accepts BEFORE INSERT OR UPDATE ON public.date_invitations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_recipient_accepts();
CREATE TRIGGER enforce_recipient_accepts BEFORE INSERT OR UPDATE ON public.date_proposals
  FOR EACH ROW EXECUTE FUNCTION public.enforce_recipient_accepts();
CREATE TRIGGER enforce_recipient_accepts BEFORE INSERT OR UPDATE ON public.friendships
  FOR EACH ROW EXECUTE FUNCTION public.enforce_recipient_accepts();

-- 10) Staff QR tokens from a cryptographic random source
ALTER TABLE public.venue_staff
  ALTER COLUMN qr_code_token SET DEFAULT upper(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));