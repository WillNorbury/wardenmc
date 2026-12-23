ALTER TABLE public.profiles ADD COLUMN banner_url text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_banner_url_valid CHECK (banner_url IS NULL OR (char_length(banner_url) <= 500 AND banner_url ~ '^https://'));
GRANT SELECT (banner_url) ON public.profiles TO anon, authenticated;