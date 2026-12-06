
CREATE TABLE public.duo_cards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  image_urls TEXT[] NOT NULL DEFAULT '{}',
  audio_url TEXT,
  audio_name TEXT,
  preset_key TEXT NOT NULL DEFAULT 'lofi',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.duo_cards TO anon;
GRANT SELECT, INSERT ON public.duo_cards TO authenticated;
GRANT ALL ON public.duo_cards TO service_role;

ALTER TABLE public.duo_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create a duo card"
  ON public.duo_cards FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can read a duo card"
  ON public.duo_cards FOR SELECT
  TO anon, authenticated
  USING (true);
