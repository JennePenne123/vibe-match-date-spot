-- 1) One-time voucher QR tokens ------------------------------------------------
CREATE TABLE public.voucher_qr_tokens (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid NOT NULL REFERENCES public.vouchers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '15 minutes')
);
CREATE INDEX voucher_qr_tokens_user_id_idx ON public.voucher_qr_tokens (user_id);
CREATE INDEX voucher_qr_tokens_voucher_id_idx ON public.voucher_qr_tokens (voucher_id);

REVOKE ALL ON public.voucher_qr_tokens FROM PUBLIC, anon, authenticated;
-- Column-level insert: created_at / expires_at / token always come from the defaults.
GRANT SELECT, DELETE ON public.voucher_qr_tokens TO authenticated;
GRANT INSERT (voucher_id, user_id) ON public.voucher_qr_tokens TO authenticated;
GRANT ALL ON public.voucher_qr_tokens TO service_role;

ALTER TABLE public.voucher_qr_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users create QR tokens for vouchers they own"
  ON public.voucher_qr_tokens FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.reward_redemptions rr
      WHERE rr.user_id = (SELECT auth.uid())
        AND rr.voucher_id = voucher_qr_tokens.voucher_id
    )
  );
CREATE POLICY "Users view own QR tokens"
  ON public.voucher_qr_tokens FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users delete own QR tokens"
  ON public.voucher_qr_tokens FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 2) ai_date_recommendations: nothing in the app writes these from the browser ---
DROP POLICY IF EXISTS "Users can insert their own recommendations" ON public.ai_date_recommendations;
DROP POLICY IF EXISTS "Users can update their own recommendations" ON public.ai_date_recommendations;
REVOKE INSERT, UPDATE ON public.ai_date_recommendations FROM authenticated, anon;

-- 3) ai_compatibility_scores: a per-person cache, visible only to who stored it --
DROP POLICY IF EXISTS "Users can delete their own compatibility scores" ON public.ai_compatibility_scores;
DROP POLICY IF EXISTS "Users can insert their own compatibility scores" ON public.ai_compatibility_scores;
DROP POLICY IF EXISTS "Users can update their own compatibility scores" ON public.ai_compatibility_scores;
DROP POLICY IF EXISTS "Users can view their own compatibility scores" ON public.ai_compatibility_scores;

CREATE POLICY "Users view compatibility scores they stored"
  ON public.ai_compatibility_scores FOR SELECT TO authenticated
  USING (user1_id = (SELECT auth.uid()));
CREATE POLICY "Users store their own compatibility scores"
  ON public.ai_compatibility_scores FOR INSERT TO authenticated
  WITH CHECK (user1_id = (SELECT auth.uid()));
CREATE POLICY "Users update compatibility scores they stored"
  ON public.ai_compatibility_scores FOR UPDATE TO authenticated
  USING (user1_id = (SELECT auth.uid()))
  WITH CHECK (user1_id = (SELECT auth.uid()));
CREATE POLICY "Users delete compatibility scores they stored"
  ON public.ai_compatibility_scores FOR DELETE TO authenticated
  USING (user1_id = (SELECT auth.uid()));

-- 4) Pro membership check + city rankings ---------------------------------------
CREATE OR REPLACE FUNCTION public.is_pro_partner(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.partner_profiles pp
    WHERE pp.user_id = _user_id
      AND pp.membership_tier = 'pro'
      AND (pp.membership_valid_until IS NULL OR pp.membership_valid_until > now())
  );
$$;
REVOKE ALL ON FUNCTION public.is_pro_partner(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_pro_partner(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.get_city_venue_rankings(_city text)
 RETURNS TABLE(venue_id text, venue_name text, venue_address text, cuisine_type text, price_range text, visit_count bigint, avg_rating numeric, review_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Admins, or venue partners with an active Pro membership
  IF NOT public.has_role(auth.uid(), 'admin')
     AND NOT (public.has_role(auth.uid(), 'venue_partner') AND public.is_pro_partner(auth.uid())) THEN
    RAISE EXCEPTION 'Unauthorized: City rankings require an active Pro membership';
  END IF;

  RETURN QUERY
  SELECT
    v.id AS venue_id,
    v.name AS venue_name,
    v.address AS venue_address,
    v.cuisine_type,
    v.price_range,
    COUNT(DISTINCT di.id) FILTER (WHERE di.date_status = 'completed') AS visit_count,
    COALESCE(ROUND(AVG(df.rating)::numeric, 1), 0) AS avg_rating,
    COUNT(DISTINCT df.id) AS review_count
  FROM venues v
  LEFT JOIN date_invitations di ON di.venue_id = v.id AND di.date_status = 'completed'
  LEFT JOIN date_feedback df ON df.invitation_id = di.id
  WHERE v.is_active = true
    AND v.address ILIKE '%' || _city || '%'
  GROUP BY v.id, v.name, v.address, v.cuisine_type, v.price_range
  ORDER BY visit_count DESC, avg_rating DESC;
END;
$function$;

-- 5) venue_visits: "verified" must be backed by an accepted date at that venue ---
CREATE OR REPLACE FUNCTION public.guard_venue_visit_verification()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Server-side writers (service role, no user) are trusted.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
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
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_venue_visit_verification() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER guard_venue_visit_verification
  BEFORE INSERT OR UPDATE ON public.venue_visits
  FOR EACH ROW EXECUTE FUNCTION public.guard_venue_visit_verification();