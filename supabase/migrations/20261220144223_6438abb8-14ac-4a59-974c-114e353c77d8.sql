DROP POLICY IF EXISTS "Users can insert their own redemptions" ON public.reward_redemptions;
DROP POLICY IF EXISTS "Users can create redemptions" ON public.voucher_redemptions;

DROP POLICY "Partners can manage their venue vouchers" ON public.vouchers;
CREATE POLICY "Partners can view their venue vouchers" ON public.vouchers
  FOR SELECT TO authenticated USING (partner_id = (SELECT auth.uid()));
CREATE POLICY "Partners can delete their venue vouchers" ON public.vouchers
  FOR DELETE TO authenticated USING (partner_id = (SELECT auth.uid()));
CREATE POLICY "Partners can create vouchers for their venues" ON public.vouchers
  FOR INSERT TO authenticated
  WITH CHECK (
    partner_id = (SELECT auth.uid())
    AND public.has_role((SELECT auth.uid()), 'venue_partner'::public.app_role)
    AND EXISTS (
      SELECT 1 FROM public.venue_partnerships vp
      WHERE vp.partner_id = (SELECT auth.uid()) AND vp.venue_id = vouchers.venue_id
        AND vp.status IN ('approved', 'active'))
  );
CREATE POLICY "Partners can update vouchers for their venues" ON public.vouchers
  FOR UPDATE TO authenticated
  USING (partner_id = (SELECT auth.uid()))
  WITH CHECK (
    partner_id = (SELECT auth.uid())
    AND public.has_role((SELECT auth.uid()), 'venue_partner'::public.app_role)
    AND EXISTS (
      SELECT 1 FROM public.venue_partnerships vp
      WHERE vp.partner_id = (SELECT auth.uid()) AND vp.venue_id = vouchers.venue_id
        AND vp.status IN ('approved', 'active'))
  );