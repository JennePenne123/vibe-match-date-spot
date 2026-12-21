CREATE OR REPLACE FUNCTION public.guard_venue_visit_verification()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_presence boolean := COALESCE(current_setting('hioutz.visit_presence_write', true), '') = '1';
BEGIN
  -- Server-side writers (service role, no user) are trusted.
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- What a visit belongs to and when it started never changes.
    NEW.user_id := OLD.user_id;
    NEW.invitation_id := OLD.invitation_id;
    NEW.venue_id := OLD.venue_id;
    NEW.arrived_at := OLD.arrived_at;
    IF NOT v_presence THEN
      -- Presence is only recorded through confirm_visit_presence().
      NEW.verified := OLD.verified;
      NEW.first_seen_at := OLD.first_seen_at;
      NEW.last_seen_at := OLD.last_seen_at;
      NEW.closest_distance_m := OLD.closest_distance_m;
    END IF;
  ELSE
    NEW.arrived_at := now();
    NEW.left_at := NULL;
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

  IF TG_OP = 'INSERT' THEN
    -- Times come from the server clock, never from the device.
    NEW.first_seen_at := CASE WHEN NEW.verified THEN now() END;
    NEW.last_seen_at := NEW.first_seen_at;
  ELSIF NOT NEW.verified THEN
    NEW.first_seen_at := OLD.first_seen_at;
    NEW.last_seen_at := OLD.last_seen_at;
  END IF;

  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_venue_visit_verification() FROM PUBLIC, anon, authenticated;