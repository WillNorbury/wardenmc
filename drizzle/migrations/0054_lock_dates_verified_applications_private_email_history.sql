-- The server, not the member, sets the posting date.
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.issues FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.support_ticket_messages FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.user_reports FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.user_skripts FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();
CREATE TRIGGER protect_created_at BEFORE INSERT OR UPDATE ON public.reviews FOR EACH ROW EXECUTE FUNCTION public.protect_created_at();

-- Applications are only readable once the device check is complete.
CREATE POLICY "Verified sessions read applications" ON public.applications
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING ((SELECT public.current_device_session_verified()));

-- Email history: staff screens see masked addresses; full ones stay server-only.
ALTER TABLE public.email_send_log
  ADD COLUMN recipient_masked text GENERATED ALWAYS AS (regexp_replace(recipient_email, '^(.)[^@]*@', '\1***@')) STORED;
REVOKE SELECT ON public.email_send_log FROM anon, authenticated;
GRANT SELECT (id, message_id, template_name, recipient_masked, status, error_message, created_at)
  ON public.email_send_log TO authenticated;

ALTER TABLE public.news_email_deliveries
  ADD COLUMN recipient_masked text GENERATED ALWAYS AS (regexp_replace(recipient_email, '^(.)[^@]*@', '\1***@')) STORED;
REVOKE SELECT ON public.news_email_deliveries FROM anon, authenticated;
GRANT SELECT (id, news_id, recipient_masked, status, error, is_test, created_at, updated_at)
  ON public.news_email_deliveries TO authenticated;

ALTER TABLE public.admin_broadcast_logs
  ADD COLUMN test_email_masked text GENERATED ALWAYS AS (regexp_replace(test_email, '^(.)[^@]*@', '\1***@')) STORED;
REVOKE SELECT ON public.admin_broadcast_logs FROM anon, authenticated;
GRANT SELECT (id, sender_id, category, from_address, subject, message_preview, total_recipients, queued_count, failed_count, test_email_masked, created_at)
  ON public.admin_broadcast_logs TO authenticated;
COMMENT ON COLUMN public.admin_broadcast_logs.sender_email IS 'DEPRECATED: the sender is identified by sender_id.';