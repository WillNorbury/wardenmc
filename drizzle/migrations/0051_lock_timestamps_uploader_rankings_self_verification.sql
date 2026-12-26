CREATE OR REPLACE FUNCTION public.protect_created_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('anon', 'authenticated') THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.created_at := OLD.created_at;
    ELSE
      NEW.created_at := now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_created_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS protect_created_at ON public.community_clips;
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.community_clips FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
DROP TRIGGER IF EXISTS protect_created_at ON public.clip_comments;
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.clip_comments FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
DROP TRIGGER IF EXISTS protect_created_at ON public.item_reviews;
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.item_reviews FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
DROP TRIGGER IF EXISTS protect_created_at ON public.mod_reviews;
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.mod_reviews FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
DROP TRIGGER IF EXISTS protect_created_at ON public.applications;
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
DROP TRIGGER IF EXISTS protect_created_at ON public.ban_appeals;
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.ban_appeals FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
DROP TRIGGER IF EXISTS protect_created_at ON public.contact_messages;
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.contact_messages FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();

CREATE OR REPLACE FUNCTION public.protect_admin_skript_uploader()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('anon', 'authenticated') THEN
    NEW.uploaded_by := OLD.uploaded_by;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_admin_skript_uploader() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS protect_admin_skript_uploader ON public.admin_skripts;
CREATE TRIGGER protect_admin_skript_uploader BEFORE UPDATE ON public.admin_skripts FOR EACH ROW EXECUTE FUNCTION public.protect_admin_skript_uploader();

DROP POLICY IF EXISTS "Admins can insert player tiers" ON public.player_tiers;
DROP POLICY IF EXISTS "Admins can update player tiers" ON public.player_tiers;
DROP POLICY IF EXISTS "Admins can delete player tiers" ON public.player_tiers;
CREATE POLICY "Owners can insert player tiers" ON public.player_tiers FOR INSERT TO authenticated
  WITH CHECK (private.has_role(auth.uid(), 'owner'::public.app_role));
CREATE POLICY "Owners can update player tiers" ON public.player_tiers FOR UPDATE TO authenticated
  USING (private.has_role(auth.uid(), 'owner'::public.app_role))
  WITH CHECK (private.has_role(auth.uid(), 'owner'::public.app_role));
CREATE POLICY "Owners can delete player tiers" ON public.player_tiers FOR DELETE TO authenticated
  USING (private.has_role(auth.uid(), 'owner'::public.app_role));

CREATE OR REPLACE FUNCTION public.protect_profile_verified()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.verified IS DISTINCT FROM OLD.verified
     AND auth.uid() IS NOT NULL
     AND NOT private.has_role(auth.uid(), 'owner'::app_role)
     AND NOT (private.has_role(auth.uid(), 'admin'::app_role) AND auth.uid() <> OLD.id) THEN
    NEW.verified := OLD.verified;
  END IF;
  RETURN NEW;
END;
$$;