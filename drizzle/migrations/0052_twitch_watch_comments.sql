CREATE TABLE public.twitch_watch_comments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 channel text NOT NULL CHECK (channel ~ '^[a-z0-9_]{2,32}$'),
 video_id text NOT NULL DEFAULT 'live' CHECK (video_id = 'live' OR video_id ~ '^[0-9]{1,30}$'),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 parent_id uuid,
 body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(channel, video_id, id),
 FOREIGN KEY(channel,video_id,parent_id) REFERENCES public.twitch_watch_comments(channel,video_id,id) ON DELETE CASCADE,
 CHECK(parent_id IS DISTINCT FROM id)
);
CREATE INDEX twitch_watch_room_idx ON public.twitch_watch_comments(channel,video_id,created_at,id);
CREATE INDEX twitch_watch_user_idx ON public.twitch_watch_comments(user_id);
CREATE INDEX twitch_watch_parent_idx ON public.twitch_watch_comments(channel,video_id,parent_id);
GRANT SELECT ON public.twitch_watch_comments TO anon, authenticated;
GRANT INSERT, DELETE ON public.twitch_watch_comments TO authenticated;
GRANT ALL ON public.twitch_watch_comments TO service_role;
ALTER TABLE public.twitch_watch_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public watch comments" ON public.twitch_watch_comments FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY "Members post own watch comments" ON public.twitch_watch_comments FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()) AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.twitch_login=channel));
CREATE POLICY "Members delete own watch comments" ON public.twitch_watch_comments FOR DELETE TO authenticated USING(user_id=(select auth.uid()));
CREATE FUNCTION public.validate_twitch_watch_comment() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
BEGIN
 IF TG_OP='INSERT' THEN NEW.created_at=now(); END IF;
 IF NEW.parent_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.twitch_watch_comments p WHERE p.id=NEW.parent_id AND p.channel=NEW.channel AND p.video_id=NEW.video_id AND p.parent_id IS NULL) THEN RAISE EXCEPTION 'Reply must belong to a top-level comment in this broadcast'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_twitch_watch_comment BEFORE INSERT ON public.twitch_watch_comments FOR EACH ROW EXECUTE FUNCTION public.validate_twitch_watch_comment();
ALTER PUBLICATION supabase_realtime ADD TABLE public.twitch_watch_comments;