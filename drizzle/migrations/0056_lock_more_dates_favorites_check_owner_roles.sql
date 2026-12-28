CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.plugins FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.plugin_versions FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.user_servers FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();

CREATE OR REPLACE FUNCTION public.toggle_plugin_favorite(_plugin_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  existed boolean;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT public.current_device_session_verified() THEN
    RAISE EXCEPTION 'Verify this sign-in first, then try again' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.plugins WHERE id = _plugin_id) THEN
    RAISE EXCEPTION 'plugin not found';
  END IF;
  DELETE FROM public.plugin_favorites
    WHERE user_id = uid AND plugin_id = _plugin_id
    RETURNING true INTO existed;
  IF existed THEN RETURN false; END IF;
  INSERT INTO public.plugin_favorites(user_id, plugin_id) VALUES (uid, _plugin_id);
  RETURN true;
END;
$function$;

CREATE POLICY "Verified sessions add favorites" ON public.plugin_favorites
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.current_device_session_verified()));
CREATE POLICY "Verified sessions change favorites" ON public.plugin_favorites
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING ((SELECT public.current_device_session_verified()))
  WITH CHECK ((SELECT public.current_device_session_verified()));
CREATE POLICY "Verified sessions remove favorites" ON public.plugin_favorites
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING ((SELECT public.current_device_session_verified()));

CREATE POLICY "Only owners add owner-level roles" ON public.user_roles
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (role::text NOT IN ('owner', 'founder', 'star') OR private.has_role((SELECT auth.uid()), 'owner'::public.app_role));
CREATE POLICY "Only owners change owner-level roles" ON public.user_roles
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (role::text NOT IN ('owner', 'founder', 'star') OR private.has_role((SELECT auth.uid()), 'owner'::public.app_role))
  WITH CHECK (role::text NOT IN ('owner', 'founder', 'star') OR private.has_role((SELECT auth.uid()), 'owner'::public.app_role));
CREATE POLICY "Only owners remove owner-level roles" ON public.user_roles
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (role::text NOT IN ('owner', 'founder', 'star') OR private.has_role((SELECT auth.uid()), 'owner'::public.app_role));
