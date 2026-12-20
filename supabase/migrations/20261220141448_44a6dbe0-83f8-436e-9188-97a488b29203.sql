DROP POLICY IF EXISTS "Admins can read feature flags" ON public.feature_flags;
CREATE POLICY "Admins can read feature flags"
ON public.feature_flags
FOR SELECT
TO authenticated
USING (public.has_role((select auth.uid()), 'admin'::app_role));