CREATE OR REPLACE FUNCTION public.is_staff_user(_uid uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _uid IS NULL THEN RETURN false; END IF;
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    IF auth.uid() IS NULL THEN RETURN false; END IF;
    IF _uid IS DISTINCT FROM auth.uid()
       AND NOT (private.has_role(auth.uid(), 'admin'::public.app_role)
                OR private.has_role(auth.uid(), 'owner'::public.app_role)) THEN
      RETURN false;
    END IF;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _uid
      AND role IN ('founder','star','owner','manager','developer','sr_admin','admin','sr_mod','mod','sr_helper','helper')
  );
END;
$$;