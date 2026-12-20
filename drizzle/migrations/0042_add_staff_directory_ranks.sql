ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'staff_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'media_manager';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'jr_mod';
CREATE POLICY "Public directory additional staff ranks" ON public.user_roles FOR SELECT TO anon, authenticated USING (role::text IN ('director', 'exec_manager', 'community_manager', 'staff_manager', 'media_manager', 'jr_mod'));