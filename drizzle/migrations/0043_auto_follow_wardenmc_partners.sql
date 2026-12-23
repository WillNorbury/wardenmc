CREATE OR REPLACE FUNCTION public.auto_follow_official_accounts()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_follows (follower_id, followee_id)
  SELECT NEW.id, f FROM unnest(ARRAY[
    '4678ff29-72d6-4001-a664-4074f0d34585'::uuid,
    '96e1e8c0-3029-4d21-aa6c-7915713b8f5e'::uuid,
    '1717bc70-df07-4151-b2d6-3cba5a0b34ad'::uuid,
    'ea41d95d-4d7f-4e94-8516-6d6586f8667c'::uuid]) f
  WHERE f <> NEW.id AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = f)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.auto_follow_official_accounts() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS auto_follow_official_accounts ON public.profiles;
CREATE TRIGGER auto_follow_official_accounts AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.auto_follow_official_accounts();

INSERT INTO public.user_follows (follower_id, followee_id)
SELECT p.id, f
FROM public.profiles p
CROSS JOIN unnest(ARRAY[
  '4678ff29-72d6-4001-a664-4074f0d34585'::uuid,
  '96e1e8c0-3029-4d21-aa6c-7915713b8f5e'::uuid,
  '1717bc70-df07-4151-b2d6-3cba5a0b34ad'::uuid,
  'ea41d95d-4d7f-4e94-8516-6d6586f8667c'::uuid]) f
WHERE p.id <> f
  AND EXISTS (SELECT 1 FROM public.profiles o WHERE o.id = f)
ON CONFLICT DO NOTHING;