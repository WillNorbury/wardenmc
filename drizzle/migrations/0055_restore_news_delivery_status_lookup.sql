CREATE OR REPLACE FUNCTION public.get_news_email_delivery_log(p_news_id uuid)
RETURNS TABLE (
  id uuid,
  recipient_masked text,
  status text,
  error text,
  is_test boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT (
    private.has_role(auth.uid(), 'admin'::public.app_role)
    OR private.has_role(auth.uid(), 'owner'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    d.id,
    d.recipient_masked,
    COALESCE(l.status, d.status) AS status,
    COALESCE(l.error_message, d.error) AS error,
    d.is_test,
    d.created_at
  FROM public.news_email_deliveries AS d
  LEFT JOIN LATERAL (
    SELECT s.status, s.error_message
    FROM public.email_send_log AS s
    WHERE s.message_id = d.message_id
    ORDER BY s.created_at DESC, s.id DESC
    LIMIT 1
  ) AS l ON TRUE
  WHERE d.news_id = p_news_id
  ORDER BY d.created_at DESC, d.id DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_news_email_delivery_log(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_news_email_delivery_log(uuid) TO authenticated, service_role;