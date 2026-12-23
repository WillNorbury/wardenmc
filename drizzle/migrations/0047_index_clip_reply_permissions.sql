CREATE INDEX clip_comments_parent_clip_idx ON public.clip_comments(parent_id,clip_id);
ALTER POLICY "Read own comment reactions" ON public.clip_comment_reactions USING ((select auth.uid())=user_id);
ALTER POLICY "React as yourself on visible comments" ON public.clip_comment_reactions WITH CHECK ((select auth.uid())=user_id AND EXISTS(SELECT 1 FROM public.clip_comments c WHERE c.id=comment_id));
ALTER POLICY "Remove own comment reactions" ON public.clip_comment_reactions USING ((select auth.uid())=user_id);