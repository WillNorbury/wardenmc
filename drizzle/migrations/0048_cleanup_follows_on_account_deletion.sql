CREATE INDEX IF NOT EXISTS user_follows_followee_id_idx ON public.user_follows (followee_id);

CREATE OR REPLACE FUNCTION public.log_profile_deletion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.user_follows
  WHERE follower_id = OLD.id OR followee_id = OLD.id;

  INSERT INTO public.account_removal_log (user_id, username, action, reason, actor_id)
  VALUES (OLD.id, COALESCE(OLD.display_name, OLD.id::text), 'deleted', 'Account removed', auth.uid());
  RETURN OLD;
END;
$function$;

COMMENT ON FUNCTION public.log_profile_deletion() IS 'Logs profile deletion and removes all follow records involving the deleted account.';