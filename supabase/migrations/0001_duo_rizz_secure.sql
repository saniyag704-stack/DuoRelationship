-- DUO Rizz / Peace Card backend baseline.
-- Use on a new project or review before applying to an existing one.
-- Media stays in a PRIVATE Storage bucket; browser uploads use signed URLs.

CREATE TABLE IF NOT EXISTS public.duo_cards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  audio_url TEXT,
  audio_name TEXT,
  preset_key TEXT NOT NULL DEFAULT 'lofi',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  media_url TEXT,
  media_type TEXT,
  upload_token_hash TEXT
);

ALTER TABLE public.duo_cards
  ADD COLUMN IF NOT EXISTS image_urls TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS audio_url TEXT,
  ADD COLUMN IF NOT EXISTS audio_name TEXT,
  ADD COLUMN IF NOT EXISTS preset_key TEXT NOT NULL DEFAULT 'lofi',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS media_url TEXT,
  ADD COLUMN IF NOT EXISTS media_type TEXT,
  ADD COLUMN IF NOT EXISTS upload_token_hash TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'duo_cards_media_type_check'
      AND conrelid = 'public.duo_cards'::regclass
  ) THEN
    ALTER TABLE public.duo_cards
      ADD CONSTRAINT duo_cards_media_type_check
      CHECK (media_type IS NULL OR media_type IN ('image', 'video'));
  END IF;
END
$$;

-- Browser recipients may read only non-secret card fields while the card is active.
-- The upload_token_hash must never be readable by anon/authenticated users.
REVOKE ALL ON TABLE public.duo_cards FROM anon, authenticated;
GRANT SELECT (
  id, message, expires_at, image_urls, audio_url, audio_name,
  preset_key, created_at, media_url, media_type
) ON TABLE public.duo_cards TO anon, authenticated;
GRANT ALL ON TABLE public.duo_cards TO service_role;

ALTER TABLE public.duo_cards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can create a duo card" ON public.duo_cards;
DROP POLICY IF EXISTS "Anyone can create a bounded duo card" ON public.duo_cards;
DROP POLICY IF EXISTS "Anyone can read a duo card" ON public.duo_cards;
DROP POLICY IF EXISTS "duo_cards_active_public_read" ON public.duo_cards;
CREATE POLICY "duo_cards_active_public_read"
  ON public.duo_cards FOR SELECT
  TO anon, authenticated
  USING (expires_at > now());

-- Remove legacy broad access, if present. The private bucket is accessed only
-- through signed upload/download URLs issued by validated server functions.
DROP POLICY IF EXISTS "Public can upload duo-cards media" ON storage.objects;
DROP POLICY IF EXISTS "Public can read duo-cards media" ON storage.objects;
