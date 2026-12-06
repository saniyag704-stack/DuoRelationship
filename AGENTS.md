# AGENTS.md — working rules for coding agents on this repo

## Read first
- `BUILD_SPEC.md` is the product contract: design language, every screen's
  behavior, the asset dictionary, the share-link format, and the database/RLS
  rules. Do not change a documented behavior without updating that file.

## Stack rules
- TanStack Start v1 with file-based routes in `src/routes`. Never introduce
  `react-router-dom`, `BrowserRouter`, `src/pages`, or an App.tsx page switcher.
  Never hand-edit `src/routeTree.gen.ts` — it regenerates.
- Tailwind CSS v4 through `src/styles.css` (`@theme inline`, native CSS). No
  `tailwind.config.js`. Keep all `@import` rules at the top of that file; load
  web fonts with a `<link>` in `src/routes/__root.tsx`, never by `@import`-ing a
  remote URL there.
- Server logic uses `createServerFn` from `@tanstack/react-start`; external
  callers use routes under `src/routes/api/`. Do not add edge functions.
- `src/integrations/supabase/*` and `.env` are auto-generated — regenerate
  rather than hand-edit.

## Product invariants (do not regress)
- Creating a DUO Card must never surface an error screen. Uploads fall back to
  an embedded data URL, then to preset photos, and the link still generates.
- The recipient must always get a renderable card: fetch by id first, then fall
  back to decoding URL params, then to preset defaults. A shared link is never a
  dead end.
- Audio plays only after the "TAP TO ENTER" gesture. Keep the `<audio>` element
  permanently mounted and call `play()` inside that gesture, with the WebAudio
  ambient pad as the guaranteed last resort.
- Self-destruction is enforced in SQL (`expires_at > now()` in the SELECT
  policy), not only in the UI.
- Palette stays Matte Obsidian Black `#0B0B0B` with Brushed Champagne Gold
  accents; no pure-white surfaces, no hardcoded color utilities that bypass the
  theme tokens.
- Mobile-first single column at `max-w-md`; every screen reads as a phone app.

## Before reporting work done
Run `bun run lint` and the production build. Verify the share flow in a fresh
browser session: create a card, open its link signed out, and confirm the
partner sees the chosen photos and hears the chosen track.
