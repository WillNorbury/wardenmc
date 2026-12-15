CREATE OR REPLACE FUNCTION public.get_my_private_profile()
 RETURNS TABLE(preferences jsonb, discord_id text, discord_username text, discord_avatar text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT COALESCE(pp.preferences, '{}'::jsonb), pp.discord_id, pp.discord_username, pp.discord_avatar
  FROM public.profiles p
  LEFT JOIN public.profiles_private pp ON pp.user_id = p.id
  WHERE p.id = auth.uid() AND public.current_device_session_verified();
$$;

CREATE OR REPLACE FUNCTION public.protect_discover_item_published()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT (private.has_role(auth.uid(),'admin'::app_role) OR private.has_role(auth.uid(),'owner'::app_role)
       OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('founder','star'))) THEN
    IF TG_OP = 'INSERT' THEN NEW.published := false; NEW.featured := false;
    ELSE
      NEW.published := OLD.published;
      NEW.featured := OLD.featured;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_discover_item_published ON public.discover_items;
CREATE TRIGGER protect_discover_item_published BEFORE INSERT OR UPDATE ON public.discover_items
FOR EACH ROW EXECUTE FUNCTION public.protect_discover_item_published();