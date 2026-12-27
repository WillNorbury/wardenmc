ALTER POLICY "Public watch comments" ON public.twitch_watch_comments
USING (
  user_id = (select auth.uid())
  OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.twitch_login = twitch_watch_comments.channel
  )
);