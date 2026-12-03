CREATE TABLE public.verified_device_sessions (session_id uuid PRIMARY KEY, user_id uuid NOT NULL, device_id text NOT NULL, expires_at timestamptz NOT NULL);
GRANT ALL ON public.verified_device_sessions TO service_role;
REVOKE ALL ON public.verified_device_sessions FROM anon, authenticated;
ALTER TABLE public.verified_device_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX verified_device_sessions_user_id_idx ON public.verified_device_sessions(user_id);
CREATE OR REPLACE FUNCTION public.current_device_session_verified() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT auth.uid() IS NOT NULL AND (coalesce(auth.jwt()->>'aal','') = 'aal2' OR EXISTS (
 SELECT 1 FROM public.verified_device_sessions s JOIN public.trusted_devices d ON d.user_id=s.user_id AND d.device_id=s.device_id
 WHERE s.user_id=auth.uid() AND s.session_id::text=auth.jwt()->>'session_id' AND s.expires_at>now() AND d.trusted_until>now()
 ));
$$;
REVOKE ALL ON FUNCTION public.current_device_session_verified() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.current_device_session_verified() TO authenticated,service_role;
CREATE POLICY "Verified sessions access support tickets" ON public.support_tickets AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.current_device_session_verified())) WITH CHECK ((SELECT public.current_device_session_verified()));
CREATE POLICY "Verified sessions access support messages" ON public.support_ticket_messages AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.current_device_session_verified())) WITH CHECK ((SELECT public.current_device_session_verified()));
CREATE OR REPLACE FUNCTION public.can_access_ticket(_ticket_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT public.current_device_session_verified() AND EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id=_ticket_id AND (t.user_id=auth.uid() OR private.has_role(auth.uid(),'admin'::public.app_role))); $$;
REVOKE EXECUTE ON FUNCTION public.can_access_ticket(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_access_ticket(uuid) TO authenticated,service_role;
CREATE POLICY "Owner inserts permission settings" ON public.site_content AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (key<>'role_permissions' OR (SELECT private.has_role(auth.uid(),'owner'::public.app_role)));
CREATE POLICY "Owner updates permission settings" ON public.site_content AS RESTRICTIVE FOR UPDATE TO authenticated USING (key<>'role_permissions' OR (SELECT private.has_role(auth.uid(),'owner'::public.app_role))) WITH CHECK (key<>'role_permissions' OR (SELECT private.has_role(auth.uid(),'owner'::public.app_role)));
CREATE POLICY "Owner deletes permission settings" ON public.site_content AS RESTRICTIVE FOR DELETE TO authenticated USING (key<>'role_permissions' OR (SELECT private.has_role(auth.uid(),'owner'::public.app_role)));