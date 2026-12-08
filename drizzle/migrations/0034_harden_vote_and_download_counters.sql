CREATE OR REPLACE FUNCTION public.record_vote_streak()
 RETURNS user_streaks LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
  row public.user_streaks;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  insert into public.user_streaks (user_id, vote_streak, vote_best, last_vote_date, total_votes)
  values (uid, 1, 1, today, 1)
  on conflict (user_id) do update set
    vote_streak = case
      when public.user_streaks.last_vote_date = today then public.user_streaks.vote_streak
      when public.user_streaks.last_vote_date = today - 1 then public.user_streaks.vote_streak + 1
      else 1 end,
    total_votes = public.user_streaks.total_votes
      + case when public.user_streaks.last_vote_date = today then 0 else 1 end,
    last_vote_date = today,
    updated_at = now()
  returning * into row;
  update public.user_streaks set vote_best = greatest(vote_best, vote_streak)
    where user_id = uid returning * into row;
  return row;
end;
$function$;

CREATE OR REPLACE FUNCTION public.record_plugin_download(_plugin_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.plugins WHERE id = _plugin_id AND published = true AND user_id <> uid) THEN
    RETURN;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(uid::text || ':' || _plugin_id::text, 0));
  IF EXISTS (SELECT 1 FROM public.plugin_downloads WHERE plugin_id = _plugin_id AND user_id = uid
             AND created_at > now() - interval '1 day') THEN
    RETURN;
  END IF;
  INSERT INTO public.plugin_downloads (plugin_id, user_id) VALUES (_plugin_id, uid);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.record_plugin_download(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_plugin_download(uuid) TO authenticated, service_role;