ALTER TABLE public.plugin_versions
  ADD COLUMN name text,
  ADD COLUMN description text,
  ADD COLUMN authors text[];

COMMENT ON COLUMN public.plugin_versions.name IS 'Optional manifest display name for this uploaded version; falls back to the plugin name.';
COMMENT ON COLUMN public.plugin_versions.description IS 'Optional manifest description for this uploaded version; NULL falls back to the plugin summary.';
COMMENT ON COLUMN public.plugin_versions.authors IS 'Optional manifest author list for this uploaded version; NULL falls back to the plugin author.';