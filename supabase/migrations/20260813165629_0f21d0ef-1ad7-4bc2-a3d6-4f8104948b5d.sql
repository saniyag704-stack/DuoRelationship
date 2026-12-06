ALTER TABLE public.duo_cards
  ADD COLUMN IF NOT EXISTS media_url text,
  ADD COLUMN IF NOT EXISTS media_type text;

ALTER TABLE public.duo_cards
  ADD CONSTRAINT duo_cards_media_type_check
  CHECK (media_type IS NULL OR media_type IN ('image', 'video'));

GRANT SELECT, INSERT ON public.duo_cards TO anon, authenticated;
GRANT ALL ON public.duo_cards TO service_role;