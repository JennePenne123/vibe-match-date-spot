REVOKE ALL ON FUNCTION public.enforce_recipient_accepts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_partner_profile_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.mark_client_api_usage() FROM PUBLIC, anon, authenticated;