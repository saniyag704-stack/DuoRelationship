# DUO — Your AI Relationship Coach (source export)

Complete source for a premium, responsive Gen Z relationship app: chat
decoding, conversation rehearsal, apology scripts, and a self-destructing
"DUO Card" peace offering with your own photos and music.

The interface stays single-column on phones and expands into a desktop workspace
with a responsive dashboard and horizontal navigation on larger screens.

**Start with [BUILD_SPEC.md](BUILD_SPEC.md)** — it documents the product,
design language, every screen's behavior, the asset dictionary, the share-link
format, and the database/RLS contract, precisely enough to rebuild this app from
zero on any stack.

## Run it as-is

```bash
bun install
cp .env.example .env    # fill in your own Supabase URL + publishable key
bun run dev             # http://localhost:8080
```

Then apply the SQL in `supabase/migrations/` in order, and create a **public**
storage bucket named `duo-cards` (the migrations reference it but cannot create
it).

## Layout

- `src/routes/` — Home, Decode, Simulator, Rizz, plus the recipient routes
  `view-card.tsx` and `peace.$id.tsx`
- `src/components/` — `app-shell.tsx` (nav), `duo-card.tsx` (creator +
  partner view), `duo-ui.tsx` (score ring, reveals), `ui/` (shadcn primitives)
- `src/lib/` — `duo-assets.ts`, `duo-link.ts`, `duo-upload.ts`
- `src/styles.css` — Tailwind v4 theme: obsidian black + champagne gold
- `supabase/migrations/` — `duo_cards` table, RLS policies, grants

## Notes

- `.env.example` holds placeholders only; no live keys ship in this export.
- `src/integrations/supabase/` files are auto-generated clients — regenerate
  or hand-point them at your own backend rather than editing them.
- `bunfig.toml` carries a 24h package release-age guard; drop it if you don't
  want it.
