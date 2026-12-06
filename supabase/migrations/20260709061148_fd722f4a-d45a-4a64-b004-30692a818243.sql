
CREATE POLICY "Public can upload duo-cards media"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'duo-cards');

CREATE POLICY "Public can read duo-cards media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'duo-cards');
