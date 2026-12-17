-- 1. Private profile rows require a verified device session, not just a signed-in session.
ALTER POLICY "Users read own private profile" ON public.profiles_private
  USING (auth.uid() = user_id AND public.current_device_session_verified());
ALTER POLICY "Users update own private profile" ON public.profiles_private
  USING (auth.uid() = user_id AND public.current_device_session_verified())
  WITH CHECK (auth.uid() = user_id AND public.current_device_session_verified());
ALTER POLICY "Users delete own private profile" ON public.profiles_private
  USING (auth.uid() = user_id AND public.current_device_session_verified());
ALTER POLICY "Users upsert own private profile" ON public.profiles_private
  WITH CHECK (auth.uid() = user_id AND public.current_device_session_verified());
REVOKE ALL ON public.profiles_private FROM anon;

-- 2. The store is sign-in only, so its catalog is readable by signed-in members only.
ALTER POLICY "Store items public read" ON public.store_items TO authenticated USING (published);
ALTER POLICY "Store items public read" ON public.store_items RENAME TO "Members read published store items";
REVOKE ALL ON public.store_items FROM anon;

-- 3. Mod reviews: published mods only, signed-in callers only.
CREATE OR REPLACE FUNCTION public.get_public_mod_reviews(_mod_id uuid)
 RETURNS TABLE(id uuid, rating smallint, body text, created_at timestamp with time zone, updated_at timestamp with time zone, author_name text, author_avatar text, author_mc_username text, author_ref text, is_mine boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.id, r.rating, r.body, r.created_at, r.updated_at,
         p.display_name, p.avatar_url, p.mc_username,
         left(r.user_id::text, 8),
         (auth.uid() IS NOT NULL AND r.user_id = auth.uid())
  FROM public.mod_reviews r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.mod_id = _mod_id
    AND (
      r.user_id = auth.uid()
      OR private.has_role(auth.uid(), 'admin'::app_role)
      OR private.has_role(auth.uid(), 'owner'::app_role)
      OR EXISTS (SELECT 1 FROM public.mods m WHERE m.id = r.mod_id AND m.published)
    )
  ORDER BY r.created_at DESC;
$function$;
REVOKE EXECUTE ON FUNCTION public.get_public_mod_reviews(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_mod_reviews(uuid) TO authenticated, service_role;

-- 4. Item reviews: only for targets the caller is allowed to see.
CREATE OR REPLACE FUNCTION public.get_public_item_reviews(_target_type text, _target_id uuid)
 RETURNS TABLE(id uuid, rating smallint, body text, created_at timestamp with time zone, updated_at timestamp with time zone, author_name text, author_avatar text, author_mc_username text, author_ref text, is_mine boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.id, r.rating, r.body, r.created_at, r.updated_at,
         p.display_name, p.avatar_url, p.mc_username,
         left(r.user_id::text, 8),
         (auth.uid() IS NOT NULL AND r.user_id = auth.uid())
  FROM public.item_reviews r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.target_type = _target_type AND r.target_id = _target_id
    AND (
      r.user_id = auth.uid()
      OR private.has_role(auth.uid(), 'admin'::app_role)
      OR private.has_role(auth.uid(), 'owner'::app_role)
      OR CASE r.target_type
           WHEN 'plugin' THEN EXISTS (
             SELECT 1 FROM public.plugins pl
             WHERE pl.id = r.target_id AND (pl.published OR pl.user_id = auth.uid()))
           WHEN 'discover_item' THEN EXISTS (
             SELECT 1 FROM public.discover_items d
             WHERE d.id = r.target_id AND d.published)
           WHEN 'store_item' THEN auth.uid() IS NOT NULL AND EXISTS (
             SELECT 1 FROM public.store_items s
             WHERE s.id = r.target_id AND s.published)
           ELSE false
         END
    )
  ORDER BY r.created_at DESC;
$function$;
REVOKE EXECUTE ON FUNCTION public.get_public_item_reviews(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_item_reviews(text, uuid) TO anon, authenticated, service_role;