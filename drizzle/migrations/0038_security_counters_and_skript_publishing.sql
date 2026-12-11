REVOKE EXECUTE ON FUNCTION public.record_vote_streak() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_user_skript_download(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_plugin_rating_summaries(_plugin_ids uuid[])
 RETURNS TABLE(plugin_id uuid, avg_rating numeric, review_count bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT r.target_id, AVG(r.rating)::numeric, COUNT(*)
  FROM public.item_reviews r JOIN public.plugins p ON p.id = r.target_id
  WHERE r.target_type = 'plugin' AND r.target_id = ANY(_plugin_ids)
    AND (p.published OR p.user_id = auth.uid() OR private.has_role(auth.uid(),'admin'::app_role) OR private.has_role(auth.uid(),'owner'::app_role))
  GROUP BY r.target_id
$$;

CREATE OR REPLACE FUNCTION public.get_plugin_favorite_counts(_plugin_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS TABLE(plugin_id uuid, total bigint)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT f.plugin_id, count(*)::bigint
  FROM public.plugin_favorites f JOIN public.plugins p ON p.id = f.plugin_id
  WHERE (_plugin_ids IS NULL OR f.plugin_id = ANY(_plugin_ids))
    AND (p.published OR p.user_id = auth.uid() OR private.has_role(auth.uid(),'admin'::app_role) OR private.has_role(auth.uid(),'owner'::app_role))
  GROUP BY f.plugin_id;
$$;

CREATE OR REPLACE FUNCTION public.protect_user_skript_published()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT (private.has_role(auth.uid(),'admin'::app_role) OR private.has_role(auth.uid(),'owner'::app_role)
       OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role IN ('founder','star'))) THEN
    IF TG_OP = 'INSERT' THEN NEW.published := false;
    ELSIF NEW.published IS DISTINCT FROM OLD.published THEN NEW.published := OLD.published; END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_user_skript_published ON public.user_skripts;
CREATE TRIGGER protect_user_skript_published BEFORE INSERT OR UPDATE ON public.user_skripts
FOR EACH ROW EXECUTE FUNCTION public.protect_user_skript_published();