
DROP POLICY IF EXISTS "Anyone can create a duo card" ON public.duo_cards;

CREATE POLICY "Anyone can create a bounded duo card"
  ON public.duo_cards FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(message) BETWEEN 1 AND 2000
    AND expires_at > now()
    AND expires_at < now() + interval '8 days'
    AND array_length(image_urls, 1) IS DISTINCT FROM 0
    AND coalesce(array_length(image_urls, 1), 0) <= 6
    AND preset_key IN ('lofi','golden','midnight')
  );
