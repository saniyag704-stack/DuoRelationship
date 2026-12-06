GRANT SELECT, INSERT ON public.duo_cards TO anon, authenticated;
GRANT ALL ON public.duo_cards TO service_role;

DROP POLICY IF EXISTS "Anyone can create a bounded duo card" ON public.duo_cards;
CREATE POLICY "Anyone can create a bounded duo card"
ON public.duo_cards
FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(message) BETWEEN 1 AND 2000
  AND expires_at > now()
  AND expires_at < now() + interval '8 days'
  AND COALESCE(array_length(image_urls, 1), 0) <= 6
  AND preset_key IN ('lofi', 'golden_hour', 'midnight')
  AND (media_type IS NULL OR media_type IN ('image', 'video'))
  AND (media_url IS NULL OR char_length(media_url) <= 10000000)
  AND (audio_url IS NULL OR char_length(audio_url) <= 10000000)
  AND (audio_name IS NULL OR char_length(audio_name) <= 180)
);

DROP POLICY IF EXISTS "Anyone can read a duo card" ON public.duo_cards;
CREATE POLICY "Anyone can read a duo card"
ON public.duo_cards
FOR SELECT
TO anon, authenticated
USING (expires_at > now());

DROP POLICY IF EXISTS "Public can upload duo-cards media" ON storage.objects;
CREATE POLICY "Public can upload duo-cards media"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'duo-cards');

DROP POLICY IF EXISTS "Public can read duo-cards media" ON storage.objects;
CREATE POLICY "Public can read duo-cards media"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'duo-cards');