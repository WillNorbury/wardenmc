CREATE TABLE public.minecraft_chat_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{1,40}$'),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  discord_channel_id text NOT NULL CHECK (discord_channel_id ~ '^[0-9]{15,22}$'),
  enabled boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.minecraft_chat_channels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone sees enabled chats" ON public.minecraft_chat_channels FOR SELECT USING (enabled OR private.has_role(auth.uid(),'admin'::app_role) OR private.has_role(auth.uid(),'owner'::app_role));
CREATE POLICY "Admins manage chats" ON public.minecraft_chat_channels FOR ALL TO authenticated
  USING (private.has_role(auth.uid(),'admin'::app_role) OR private.has_role(auth.uid(),'owner'::app_role))
  WITH CHECK (private.has_role(auth.uid(),'admin'::app_role) OR private.has_role(auth.uid(),'owner'::app_role));

CREATE TABLE public.minecraft_chat_cache (
  channel_id uuid PRIMARY KEY REFERENCES public.minecraft_chat_channels(id) ON DELETE CASCADE,
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.minecraft_chat_cache ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.minecraft_chat_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  channel_id uuid NOT NULL REFERENCES public.minecraft_chat_channels(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX minecraft_chat_sends_user_idx ON public.minecraft_chat_sends(user_id, created_at DESC);
ALTER TABLE public.minecraft_chat_sends ENABLE ROW LEVEL SECURITY;