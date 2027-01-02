ALTER TABLE public.discord_guild_module_settings
  DROP CONSTRAINT discord_guild_module_settings_module_check;
ALTER TABLE public.discord_guild_module_settings
  ADD CONSTRAINT discord_guild_module_settings_module_check
  CHECK (module = ANY (ARRAY['welcome'::text, 'reactionroles'::text, 'automod'::text, 'about'::text, 'verify'::text]));