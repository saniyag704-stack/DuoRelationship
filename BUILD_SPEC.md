# DUO — Your AI Relationship Coach

A premium, mobile-first web app for Gen Z: decode mixed signals, rehearse hard
conversations, generate apology scripts, and send a self-destructing "DUO Card"
peace offering with your own photos and music.

This folder is the complete source. `BUILD_SPEC.md` (this file) describes the
product precisely enough that an AI coding agent can rebuild it from scratch on
any stack, or restore it exactly on the stack it ships with.

---

## 1. Stack as shipped

| Concern         | Choice                                                                                                                                                                           |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework       | TanStack Start v1 (React 19, file-based routing in `src/routes`)                                                                                                                 |
| Build           | Vite 7 + `@lovable.dev/vite-tanstack-config` (bundles tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro/cloudflare build target, `@` path alias, VITE\_ env injection) |
| Styling         | Tailwind CSS v4 via `@tailwindcss/vite`, configured in `src/styles.css` with native `@theme inline` (no `tailwind.config.js`)                                                    |
| UI kit          | shadcn/ui (46 components in `src/components/ui`, Radix + CVA), `sonner` toasts, `lucide-react` icons                                                                             |
| Server logic    | `createServerFn` from `@tanstack/react-start` (none needed today — all writes go straight to the DB client)                                                                      |
| Backend         | Supabase: Postgres table `public.duo_cards` + storage bucket `duo-cards`                                                                                                         |
| Fonts           | Space Grotesk (display) + Inter (body), loaded with a `<link>` in `src/routes/__root.tsx`                                                                                        |
| Package manager | Bun (`bun.lock`, `bunfig.toml` with a 24h supply-chain release-age guard)                                                                                                        |

Commands: `bun install`, `bun run dev` (port 8080 in sandbox), `bun run build`,
`bun run lint`, `bun run format`.

## 2. Design language (non-negotiable)

- **Matte Obsidian Black** `#0B0B0B` everywhere; never pure-white surfaces.
- **Brushed Champagne Gold** accents — `--gold: oklch(0.92 0.055 95)`
  (`#F1E5AC`-family) for CTAs, active nav pill, score rings, hairlines.
- Textures: `card-surface` (1px gold-tinted border + soft inner glow),
  `gold-glow`, `cta-sheen` (moving highlight sweep on primary buttons),
  `aurora` (slow drifting radial glows behind the shell), `glass-card`,
  `float-in` / `animate-fade-in` entrances.
- Type: `font-display` = Space Grotesk for the D U O wordmark and headings
  (wide letter-spacing, `tracking-brand`), Inter for everything else.
- Layout: mobile-first single column with safe-area bottom padding for the
  floating pill nav. At desktop widths (900px+), expand to a full workspace
  (max 1440px), move primary navigation into the header, and use a multi-column
  home dashboard; keep focused tool screens centered at a readable width.
- Motion: subtle and expensive-feeling — count-ups, ring fills, 2s decode
  loader, typewriter apology. No bouncing/cartoonish animation.

## 3. App shell

`src/components/app-shell.tsx` wraps every tab screen:

- Header: `DUO 💛 COUPLES` wordmark badge, gold, `font-display`, links to `/`. Centered on
  mobile; on desktop it sits in a wide sticky header beside horizontal tab nav.
- Ambient animated gold aurora layer behind content (`aria-hidden`).
- Mobile: fixed bottom pill nav (blurred `rgba(15,15,15,0.85)` +
  `backdrop-filter`). Desktop: horizontal header nav. Both have 4 tabs with
  Lucide icons:
  **Home** (`/`, Home) · **Decode** (`/decode`, ScanText) ·
  **Simulator** (`/simulator`, MessagesSquare) · **Rizz** (`/rizz`, Sparkles).
  Active tab = gold filled pill with obsidian icon/label; inactive = `#A0A0A0`.

Reusable primitives live in `src/components/duo-ui.tsx`:
`useCountUp`, `ScoreRing` (SVG progress ring), `GlassCard`, `Reveal`
(scroll/entrance reveal).

## 4. Screens

### `/` — Home

- Personalized greeting strip (`Hey Couple 👋` until customized) + inline
  **Couple Names** editor (`Your Name` + `Partner's Name`, persisted to
  `localStorage` and propagated live to `DailyMicroHabitCard` &
  `SharedRitualView`) + live streak badge (`0` initially, updates on real
  activity) + live language switcher (`Hinglish`, `English`, `हिन्दी`).
- Zero dummy stats on load (`src/lib/duo-activity.ts` stores real user actions
  across `/decode`, `/simulator`, `/rizz`, and daily habits/rituals):
  - **Emotional Alignment Meter** starts in `"Your Couple Bond Pulse Is Ready ✨"`
    empty state and switches to live % ring once real actions occur.
  - **QuickStatsRow + Recent Moments** remains hidden until real actions exist.
  - **WeeklyVibeReport (Couple Love DNA)** shows `"Preview"` until unlocked by
    real user decodes/practices.
- Emotional Hero banner + live `"What DUO Reveals"` Before/After card + primary
  and Hinglish sample Decode actions → `/decode`.
- Interactive 5-mood **Daily Heart Check-In** (`Dry reply / Overthinking`,
  `Want to talk gently`, `Hurt or angry`, `Missing closeness`, `Feeling loving
  today`) with 1-tap empathetic guidance & route CTA (`/decode`, `/simulator`,
  `/rizz`).
- **4 Couple Superpowers Grid** linking cleanly to `/decode`, `/simulator`, and
  `/rizz`.
- **Daily Micro-Habit / Relationship Vitamin (`src/components/daily-micro-habit-card.tsx`)**:
  5 curated localized habits (`en`, `hinglish`, `hi`) with rotate button,
  confetti completion toggle, expandable psychology insight, and a portal Share
  Ritual modal (WhatsApp, Instagram, Telegram, X, Facebook, native share, copy
  text, and 1080×1350 PNG story card download).
- **Emotional Alignment Meter (`src/components/emotional-alignment-meter.tsx`)**:
  Gold-Rose-Emerald SVG progress ring (`88% Alignment`), localized status label,
  and `Clarity`, `Healed`, and `Streak` breakdown (plus empty onboarding fallback).
- **Quick Stats & Recent Moments (`src/components/home/QuickStatsRow.tsx`)**:
  4-tile stat strip (`Chats Decoded`, `Messages Softened`, `Moments Healed`,
  `Mindful Streak`) navigating cleanly to `/decode`, `/rizz`, or `/`, plus
  `Recent Moments` activity log.
- **Shareable Couple Love DNA (`src/components/weekly-vibe-report.tsx`)**:
  Archetype summary card (`The Calm Anchor & The Passionate Storm` · `92% Harmony`)
  with Superpower & Growth Edge tiles plus a portal Story Card modal with Copy
  Share Text.
- **Shared Couple Ritual Invite (`src/components/shared-ritual-view.tsx`)**:
  Renders both inline on `/` and full-screen when opening a shared ritual link
  (`/?t=...&m=...&lang=...&from=...`), with confetti accept button, WhatsApp
  `"I'm In 🤍"` reply, and Open Full DUO App reset.
- On load, if the URL is a shared card link (`?view=card`, `?card=true`, or
  `?id=`), Home renders the recipient experience (`SharedCardGate`) instead of
  the dashboard.
- Desktop (900px+): all Home modules span the centered responsive layout; mobile
  keeps a crisp single-column flow.

### `/decode` — Decode the Subtext

- Two input modes in one card: **paste text** textarea, and **Upload
  Screenshot** (browser-side Tesseract.js OCR in English + Hindi, progress,
  preview thumbnail, editable extracted text, clear ✕; 12 MB image limit).
  **Try Demo Screenshot** runs OCR on a readable fictional chat SVG.
- **Decode (`decodeChatWithServer`)** uses a TanStack `createServerFn`
  (`src/lib/decode-server.ts`) backed by Gemini structured JSON (`GEMINI_API_KEY`
  when set, including screenshot vision `inlineData`) with automatic fallback to
  the schema-identical local engine in `src/lib/couple-analysis.ts`.
- Automatically detects chat emotional mood (`fight_tension` vs
  `happy_connection`) without manual mood selection, strictly mirrors chat
  language (`hinglish` | `english` | `hindi`), stays gender-neutral, and
  never outputs toxic labels ("Red Flag", "Toxic", "Narcissist"):
  - **`fight_tension`**: Visual Balance Bar (Tension/Heat vs Connection Scope),
    Emotional Mirror, The Trap, Next Move Reply + Copy, Relationship Takeaway,
    and **"Fix This in Apology Rizz ⚡"** button (`/rizz?intensity=deep&style=mature`).
  - **`happy_connection`**: Warmth & Closeness Meter, Hidden Gem in Chat,
    Next Spark Idea, Next Move Reply + Copy, and a Shareable **Couple Vibe Card**
    with Copy, Share, and PNG Download actions.
- Direct threats or self-harm language surface a calm `safety_note` reflection.
- UI notes that this is a reflection (not clinical diagnosis) and OCR can misread
  words. Reset clears text, thumbnail, and results.
- `/rizz` reads `style` + `intensity` via `validateSearch`.

### `/simulator` — The Dry Run

- `src/components/sync/ConversationSimulator.tsx` + `src/lib/duo-simulator.ts`:
  - Language switcher (`Auto`, `English`, `Hinglish`, `हिन्दी`) with auto-detection.
  - 6 couple scenarios (`plans`, `replies`, `reassurance`, `trust`, `forgotten_date`, `listening`) plus **Ask partner's question** custom prompt box.
  - Live AI Partner mood badge (`hurt` / `guarded` / `softening` / `connected`), Warmth meter (`0–100%`), typing indicator, and coaching nudges.
  - **Couple Feeling Coach** showing partner's underlying feeling, how to answer clearly, and localized suggested answers with `Copy`, `Edit`, and `Send`, plus `Log Practice` (persisted to `localStorage`, confetti celebration).
  - **Live Voice-to-Text Mic** (`src/lib/voice-dictation.ts`) on both the reply composer and custom partner question inputs: uses native browser `SpeechRecognition` (`en-IN` / `hi-IN` / `en-US`) with a `500ms` startup watchdog and automatic local dev fallback (`vite-dev-stt.ts` `POST /__duo-stt`, Google Speech `en-IN` / `hi-IN` / `en-US` + offline `faster-whisper` fallback, adaptive noise gate, live interim streaming, and live sound-level bar).

### `/rizz` — Apology Rizz

- **Tone switcher**: Cute / Mature / Dramatic **×** intensity Mild / Deep
  Conflict — scripts swap live.
- Script box with **Copy & Open WhatsApp** (`encodeURIComponent` +
  `api.whatsapp.com/send?text=`).
- **Multi-platform share sheet**: WhatsApp (`api.whatsapp.com`), Instagram
  (`instagram.com/direct/inbox/`), Snapchat (custom GhostIcon → `snapchat.com`).
  Each copies the text and opens the app; when a DUO Card exists it shares the
  card link prefixed "A little something for you 💛" instead of raw text.
- **DUO Card** generator below the script box (see §5).

## 5. DUO Card — the flagship feature

`src/components/duo-card.tsx` exports `DuoCard` (creator) and `PartnerView`
(recipient).

### Creator flow

1. Apology message (from the Rizz script) + **memory picker**: upload up to 6
   photos/videos from the gallery (compressed client-side, preview chips) and a
   "Shareable Memories" preset row (stable Unsplash photo ids) so the card
   survives cross-device sharing even if an upload falls back.
2. **Music picker**: presets **Lo-Fi Bliss**, **Golden Hour**, **Midnight
   Serenade** (each with a streamable MP3 + an ambient chord fallback) or upload
   your own MP3/WAV/M4A.
3. **Create** → full-screen blurred obsidian overlay, gold spinner,
   "Encoding music & rendering photo card..." (~1.2s), then a success modal
   with the private link, **Preview Partner View 👁️** and
   **Copy & Share Link 🔗**.
4. Uploads save to **Firebase Cloud Firestore** (`src/lib/duo-firebase.ts`,
   `duo_cards/{cardId}` + bounded `chunks` subcollection storing compressed
   images plus chunked custom audio/video up to 15 MB with 7-day
   `expiresAtTs > request.time` enforcement in `firestore.rules`), falling
   back to `src/lib/duo-upload.ts` (Supabase Storage `duo-cards`) and compact
   query/hash URL tokens (`buildCardUrl`) if unreachable — **card creation never
   fails and never shows an error screen**.

### Recipient flow

Routes `src/routes/view-card.tsx` (`/view-card?id=…`) and
`src/routes/peace.$id.tsx` (`/peace/:id`) fetch the stored card by id; if that
fails they fall back to `decodeCardFromSearch(location.search)` so a link is
never a dead end. Home handles bare `?view=card&song=…&photos=…&msg=…` links.

- **Gateway "TAP TO ENTER"** screen first — the tap is the user gesture that
  legally unlocks audio (browser autoplay policy).
- Immersive landing: background music, memory carousel, typewriter apology,
  7-day **self-destruct countdown** (`useCountdown`).
- Audio engine: a permanently mounted `<audio>` element played directly inside
  the tap gesture (required by iOS Safari), with `loadeddata`/`canplay`/
  `canplaythrough` + 6s timeout detection, muted-retry, and automatic fallback
  to a WebAudio **ambient pad** (3 detuned sine oscillators + LFO) built from
  the preset's chord frequencies. Silent cards are impossible.
- Primary shared media renders as `<img>` or `<video>` from `media_url`.

## 6. Asset dictionary — `src/lib/duo-assets.ts`

Stable string ids so a link rebuilds identically on any device.

- `SONG_LIBRARY`: `lofi` ("Lo-Fi Bliss", chill · warm, 🌙, freqs 220/261.63/329.63),
  `golden_hour` ("Golden Hour", romantic · soft, 🌅, 261.63/329.63/392.0),
  `midnight` ("Midnight Serenade", deep · calm, 🎻, 174.61/220.0/293.66) —
  each bundled locally in `public/audio/*.wav` (`lofi-bliss.wav`,
  `golden-hour.wav`, `midnight-serenade.wav`) for instant same-origin playback
  on phone and PC without external stream timeouts.
- `PHOTO_LIBRARY`: `photo_1`…`photo_6` → Unsplash couple/aesthetic photos;
  `DEFAULT_PHOTO_IDS = [photo_1, photo_2, photo_3]`.
- `resolveSong(id)` and `resolvePhotos(ids)` never throw — unknown ids map to
  defaults (`lofi`, the three default photos).
- `CUSTOM_UPLOAD_FALLBACK_SONG = "golden_hour"` — a custom upload that can't
  travel maps to this preset.

## 7. Link format — `src/lib/duo-link.ts`

Deterministic, self-contained, no encoding tricks:

- Cloud card: `{origin}/view-card?id=<uuid>` (`buildStoredCardUrl`).
- Preset fallback: `{origin}/?view=card&song=<id>&photos=<id,id>&msg=<text>&exp=<ms>`
  (`buildCardUrl`).
- `fetchStoredCard(id)` selects the row where `id = cardId` **and**
  `expires_at > now()` and returns `{ message, expiresAt, images, photoIds,
song, songId, mediaUrl, mediaType, audioUrl, trackName }`.
- `decodeCardFromSearch(search)` never throws; URL params take priority over
  defaults; missing/invalid expiry becomes `now + 7 days`.
- `isCardLink(search)` detects `?view=card` or `?card=true`.
- `FALLBACK_MESSAGE` is the shipped default apology text.

## 8. Backend — Supabase

Table `public.duo_cards`:
`id uuid pk default gen_random_uuid()`, `message text not null`,
`expires_at timestamptz not null`, `image_urls text[] not null default '{}'`,
`audio_url text`, `audio_name text`, `preset_key text not null default 'lofi'`,
`created_at timestamptz default now()`, plus `media_url text` and
`media_type text` (`CHECK media_type IS NULL OR media_type IN ('image','video')`).

Storage: bucket **`duo-cards`**, public.

RLS + grants (all in `supabase/migrations/`):

- `ENABLE ROW LEVEL SECURITY`; `GRANT SELECT, INSERT` to `anon` and
  `authenticated`; `GRANT ALL` to `service_role`.
- INSERT policy "Anyone can create a bounded duo card": message 1–2000 chars,
  `expires_at > now()` and `< now() + interval '8 days'`, ≤6 images,
  `preset_key IN ('lofi','golden_hour','midnight')`, media/audio URL length
  caps, `audio_name ≤ 180`.
- SELECT policy "Anyone can read a duo card": `USING (expires_at > now())` —
  expired cards become unreadable, which is the self-destruct enforcement.
- `storage.objects` INSERT/SELECT policies scoped to `bucket_id = 'duo-cards'`.

## 9. Auth note

No auth is implemented — cards are intentionally link-only and anonymous, which
is why every policy is `anon`-visible and the self-destruct timer is enforced in
SQL rather than by login. To add accounts, layer `profiles` + `user_roles` and
tighten the SELECT policy to the card owner.

## 10. File map

```
src/
  routes/
    __root.tsx        fonts, metadata, Toaster, 404 + error boundaries
    index.tsx         Home (hero, before/after magic, heart check-in, 4 superpowers,
                      DailyMicroHabitCard, EmotionalAlignmentMeter, WeeklyVibeReport,
                      shared-card gate)
    decode.tsx        auto-mood Chat Decoder + OCR + Shareable Vibe Card
    simulator.tsx     dry-run chat with angry-mode partner + coach
    rizz.tsx          apology scripts, tone×intensity, share sheet, DUO Card
    view-card.tsx     /view-card?id=  recipient route
    peace.$id.tsx     /peace/:id recipient route (legacy/alt link shape)
  components/
    app-shell.tsx               header, aurora, floating pill nav
    daily-micro-habit-card.tsx  Relationship Vitamin habits + PNG/social share modal
    duo-card.tsx                DuoCard creator + PartnerView recipient (audio engine)
    duo-ui.tsx                  useCountUp, ScoreRing, GlassCard, Reveal
    emotional-alignment-meter.tsx  Gold-Rose SVG Alignment progress ring
    home/
      QuickStatsRow.tsx         4-tile metrics strip + Recent Moments log
    shared-ritual-view.tsx      Shared Couple Ritual Invite card & link gate
    weekly-vibe-report.tsx      Couple Love DNA Archetype + Story Card modal
    sync/
      ConversationSimulator.tsx  upgraded multilingual Safe Conversation Simulator + dual voice mic UI
    ui/               46 shadcn primitives
  lib/
    couple-analysis.ts  strict Zod/Gemini schema + bilingual/Hinglish local fallback engine
    decode-server.ts    TanStack Start server function for Gemini text + screenshot decoding
    duo-activity.ts     real localStorage user activity & alignment tracker (zero dummy data)
    duo-assets.ts     song/photo dictionary + resolvers
    duo-link.ts       link build/decode + fetchStoredCard
    duo-simulator.ts  multilingual couple feelings & conversation engine
    duo-upload.ts     compress → upload → signed URL, with fallbacks
    utils.ts          cn()
    voice-dictation.ts  live speech-to-text engine (Web Speech API + local /__duo-stt streaming fallback)
  integrations/supabase/  generated clients (do not hand-edit)
  styles.css          Tailwind v4 theme tokens + gold/obsidian utilities
  start.ts            start instance + middleware
  router.tsx          router factory
supabase/migrations/  schema, RLS, grants, storage policies
```

## 11. Rebuild-from-zero checklist (for another AI agent)

1. Scaffold React 19 + TanStack Start + Tailwind v4 + shadcn/ui; set `@` → `src`.
2. Recreate the theme tokens and utilities from §2 in the global stylesheet.
3. Build the app shell and the four tab routes with the exact behaviors in §4.
4. Implement the asset dictionary (§6) and link codec (§7) **before** the card
   UI — the creator and recipient share those functions.
5. Create the `duo_cards` table, `duo-cards` bucket, and the RLS/grants in §8;
   keep the expiry check in the SELECT policy.
6. Wire uploads with compress → upload → signed URL and the data-URL/preset
   fallbacks so card creation can never error.
7. Mount `<audio>` permanently and call `play()` inside the "TAP TO ENTER"
   gesture; keep the WebAudio ambient pad as the guaranteed last resort.
8. Verify: preview a card, open the link in a **fresh** browser session, and
   confirm the partner sees your photos, your chosen track, and hears audio.
