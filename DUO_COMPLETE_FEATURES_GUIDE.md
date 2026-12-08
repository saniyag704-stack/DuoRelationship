# DUO — Complete Features, Architecture & Full File Reference

Yeh document **`d:\relationship duo`** repository (synced with **`D:\duo app\duo-source`** aur GitHub repo `saniyag704-stack/DuoRelationship`) me maujood sabhi features, routes, Rizz card architecture, multi-screenshot Decode flow, server/build setup, aur poori file inventory ka verified reference hai.

---

## 1. App Shell & Navigation (`src/components/app-shell.tsx`)

- **Theme & Layout:** Matte Obsidian Black (`#0B0B0B`) + Brushed Champagne Gold (`#F1E5AC`), mobile-first single column (`max-w-md`), `Space Grotesk` + `Inter` fonts (`src/routes/__root.tsx`, `src/styles.css`).
- **4 Primary Navigation Tabs:**
  1. **Home (`/`)** — Couple Emotional Co-Pilot dashboard
  2. **Decode (`/decode`)** — Auto-Mood Chat Decoder + Multi-Screenshot OCR & Accountability Breakdown
  3. **Simulator (`/simulator`)** — Safe Conversation Simulator + Psychology Coach + Live Voice Mic
  4. **Rizz (`/rizz`)** — Apology Rizz Scripts + DUO Peace Card Creator
- **Recipient Card Routes:**
  - `/view-card?id=...` (`src/routes/view-card.tsx`)
  - `/peace/:id` (`src/routes/peace.$id.tsx`)
  - Home `?view=card` / `?card=true` / `?id=...` / `?c=1` (`SharedCardGate` in `src/routes/index.tsx`)

---

## 2. Homepage Features (`/`, `src/routes/index.tsx`)

1. **Personalized Greeting + Inline Couple Names Editor:**
   - Default `Hey Couple 👋` jab tak user names save na kare (`localStorage` key: `duo_couple_names_v1`).
   - **Add Names / Edit Names** button se saved names live reflect hote hain Greeting, Daily Micro-Habit, aur Shared Ritual Invite par.
2. **Live Language Switcher (`Hinglish` | `English` | `हिन्दी`):**
   - Dashboard copy, Daily Check-In moods, Daily Micro-Habits, Emotional Alignment meter, aur Shared Ritual Invite live selected language me render hote hain.
3. **Zero Dummy Data + Real Activity Tracking (`src/lib/duo-activity.ts`):**
   - `DUO_ACTIVITY_STORAGE_KEY = "duo_real_activity_v1"`.
   - Initial load par koi fake stats nahi dikhte; `/decode`, `/simulator`, `/rizz`, ya Daily Micro-Habit / Shared Ritual completion ke baad real metrics unlock hote hain:
     - **Emotional Alignment Meter (`src/components/emotional-alignment-meter.tsx`)**
     - **Quick Stats & Recent Moments (`src/components/home/QuickStatsRow.tsx`)**
     - **Couple Love DNA (`src/components/weekly-vibe-report.tsx`)**
4. **Emotional Hero + Before/After Reveal Card:**
   - Interactive `"What DUO Reveals"` comparison card + quick `/decode` launch CTAs.
5. **Interactive Daily Heart Check-In (5 Moods):**
   - `Dry reply / Overthinking`, `Want to talk gently`, `Hurt or angry`, `Missing closeness`, `Feeling loving today`.
6. **4 Couple Superpowers Grid:**
   - Direct links to Decode, Simulator, Rizz, aur DUO Peace Card.
7. **Daily Micro-Habit / Relationship Vitamin (`src/components/daily-micro-habit-card.tsx`):**
   - 5 localized couple habits (`en`, `hinglish`, `hi`), Rotate button, Confetti toggle, *"Why this works"* note, aur Share Ritual Modal (including `1080×1350` PNG Story Card download).
8. **Shared Couple Ritual Invite (`src/components/shared-ritual-view.tsx`):**
   - `/?t=...&m=...&lang=...&from=...&to=...` invite screen with confetti accept CTA, WhatsApp reply, aur full-app reset.

---

## 3. Multi-Screenshot Chat Decoder (`/decode`, `src/routes/decode.tsx`)

1. **Unlimited Multi-Screenshot Upload + Reorder (`Tesseract.js` OCR):**
   - Ek ya multiple WhatsApp/Instagram chat screenshots (`eng` + `hin` worker) sequential OCR hote hain.
   - Har screenshot `[Screenshot 1]`, `[Screenshot 2]`, ... tags aur `Partner:` / `You:` turns ke sath combine hota hai.
   - Reorder (move up/down), individual remove, editable combined transcript, 12 MB per-image guard, aur **Try Demo (2 Chats)** button included hai.
2. **Server + Local Analysis (`src/lib/decode-server.ts` & `src/lib/couple-analysis.ts`):**
   - `decodeChatWithServer` (`createServerFn`) `GEMINI_API_KEY` hone par multi-image `imageDataUrls` vision + structured JSON run karta hai; static hosting ya missing key par schema-identical local analysis engine fallback karta hai.
   - **Auto-Mood Detection:** Chat context ke basis par `fight_tension` ya `happy_connection` automatically detect hota hai.
   - **Strict Language Mirroring & Safety:** Chat language (`hinglish` | `english` | `hindi`) mirror hoti hai; non-toxic neutral guidance aur distress signals par `safety_note` dikhta hai.
3. **Professional Accountability & Couple Insights:**
   - **`fight_tension`:** Balance Bar, Emotional Mirror, **Accountability & Turning Point (`mistake_breakdown`)** (`both_contributed` / `mostly_partner` / `mostly_you` / `unclear_context` with exact turning-point & screenshot-level summary), The Trap, Next Move Reply + Copy, aur `/rizz?intensity=deep&style=mature` link.
   - **`happy_connection`:** Warmth & Closeness Meter, Hidden Gem, Next Spark Idea, Next Move Reply, aur Shareable Couple Vibe Card (Copy / Share / PNG Download).

---

## 4. Safe Conversation Simulator (`/simulator`)

- **Files:** `src/components/sync/ConversationSimulator.tsx`, `src/lib/duo-simulator.ts`, `src/routes/simulator.tsx`.
- **Languages:** `Auto`, `English`, `Hinglish`, `हिन्दी` (`detectSimLanguage`).
- **6 Built-in Scenarios + Custom Partner Question:** `plans`, `replies`, `reassurance`, `trust`, `forgotten_date`, `listening`.
- **Couple Psychology Signal Analyzer (`analyzeUserPsychology`):** Partner mood (`hurt` -> `guarded` -> `softening` -> `connected`) aur `0–100%` Warmth meter live update hota hai.
- **Couple Feeling Coach + Practice Log:** Personalized empathy feedback, localized suggested replies (`Copy`, `Edit`, `Send`), aur real activity logging.
- **Live Voice Dictation (`src/lib/voice-dictation.ts` + `src/lib/whisper-worker.ts` + `vite-dev-stt.ts`):** Browser `SpeechRecognition` (synchronous gesture startup), local dev `/__duo-stt`, aur static GitHub Pages / Firebase Hosting / Electron browsers ke liye client-side WebAssembly `Xenova/whisper-tiny` Web Worker fallback (`@huggingface/transformers`).

---

## 5. Apology Rizz & DUO Peace Card (`/rizz`, `/view-card`, `/peace/:id`)

- **Apology Rizz Scripts (`src/routes/rizz.tsx`):**
  - `Cute` / `Mature` / `Dramatic` × `Mild` / `Deep Conflict` scripts (`RIZZ_SCRIPTS`).
  - WhatsApp length guard (`<= 7600` chars) aur WhatsApp / Instagram Direct / Snapchat share actions.
- **DUO Peace Card (`src/components/duo-card.tsx`, `src/lib/duo-assets.ts`, `src/lib/duo-link.ts`, `src/lib/duo-upload.ts`, `src/lib/share-origin.ts`):**
  - **Photos:** User-chosen gallery photos only (up to 6 items; Shareable Memories stock presets removed). Photos compress into compact RIFF WebP frames packed inside `#p=v:...` hash tokens (`encodeGalleryImagesForLink` with `createImageBitmap` + `HTMLImageElement` fallback), ya Supabase `duo-cards` signed URLs jab cloud configured ho.
  - **Audio:** 3 verified preset tracks (`Lo-Fi Bliss`, `Golden Hour`, `Midnight Serenade`) + custom audio upload (`MP3` / `WAV` / `M4A`) for local preview / Supabase sync, aur `<audio>` par explicit `onError` + 5.5s stall timeout jo automatically WebAudio warm ambient pad (`startAmbientFallback`) me switch hota hai taaki partner ko kabhi silence na mile.
  - **Compact Share URL:** `?c=1&s=...&k=...` (aur optional `#p=v:...`) short query params + clean UI share pill + 7-day expiry (`expires_at > now()` in SQL RLS + client check).

---

## 6. Complete Repository & Source File Map (`d:\relationship duo`)

### Root Configuration, Docs & Server Scripts (21 Files)
- `.env.example`, `.env.local`, `.gitignore`, `.prettierignore`, `.prettierrc`
- `AGENTS.md` — Repo working rules & product invariants
- `BUILD_SPEC.md` — Product contract & asset/link/RLS specification
- `DUO_COMPLETE_FEATURES_GUIDE.md` — Complete features & file reference (this file)
- `DUO_APP_AUDIT_AND_RIZZ_ANALYSIS.md` — Full-app audit, Rizz mobile flow & Firebase report
- `DUO_SIMULATOR_AND_SERVER_GUIDE.md` — Simulator & server launcher notes
- `README.md`, `package.json`, `bun.lock`, `bunfig.toml`, `tsconfig.json`, `components.json`
- `eslint.config.js`, `firebase.json`, `vite.config.ts`, `vite-dev-stt.ts`, `start-duo-server.ps1`, `cloudflared.exe`
- `.github/workflows/deploy-pages.yml` — Automated GitHub Pages CI/CD build & deploy (`GITHUB_PAGES=true`)

### Application Source Files (`src/` — 91 Files)

#### Routes (`src/routes/` — 8 Files)
- `src/routes/__root.tsx`
- `src/routes/index.tsx`
- `src/routes/decode.tsx`
- `src/routes/simulator.tsx`
- `src/routes/rizz.tsx`
- `src/routes/view-card.tsx`
- `src/routes/peace.$id.tsx`
- `src/routes/README.md`

#### Feature Components (`src/components/` — 9 Files + 46 UI Primitives)
- `src/components/app-shell.tsx`
- `src/components/duo-card.tsx`
- `src/components/duo-ui.tsx`
- `src/components/daily-micro-habit-card.tsx`
- `src/components/emotional-alignment-meter.tsx`
- `src/components/home/QuickStatsRow.tsx`
- `src/components/shared-ritual-view.tsx`
- `src/components/sync/ConversationSimulator.tsx`
- `src/components/weekly-vibe-report.tsx`
- `src/components/ui/` (46 Shadcn/Radix UI primitives: `accordion.tsx`, `alert.tsx`, `alert-dialog.tsx`, `aspect-ratio.tsx`, `avatar.tsx`, `badge.tsx`, `breadcrumb.tsx`, `button.tsx`, `calendar.tsx`, `card.tsx`, `carousel.tsx`, `chart.tsx`, `checkbox.tsx`, `collapsible.tsx`, `command.tsx`, `context-menu.tsx`, `dialog.tsx`, `drawer.tsx`, `dropdown-menu.tsx`, `form.tsx`, `hover-card.tsx`, `input.tsx`, `input-otp.tsx`, `label.tsx`, `menubar.tsx`, `navigation-menu.tsx`, `pagination.tsx`, `popover.tsx`, `progress.tsx`, `radio-group.tsx`, `resizable.tsx`, `scroll-area.tsx`, `select.tsx`, `separator.tsx`, `sheet.tsx`, `sidebar.tsx`, `skeleton.tsx`, `slider.tsx`, `sonner.tsx`, `switch.tsx`, `table.tsx`, `tabs.tsx`, `textarea.tsx`, `toggle.tsx`, `toggle-group.tsx`, `tooltip.tsx`)

#### Business Logic, Audio/Photo Codecs & Server Functions (`src/lib/` — 16 Files)
- `src/lib/couple-analysis.ts`
- `src/lib/decode-server.ts`
- `src/lib/duo-activity.ts`
- `src/lib/duo-assets.ts`
- `src/lib/duo-assets.test.ts`
- `src/lib/duo-link.ts`
- `src/lib/duo-media.functions.ts`
- `src/lib/duo-simulator.ts`
- `src/lib/duo-upload.ts`
- `src/lib/error-capture.ts`
- `src/lib/error-page.ts`
- `src/lib/lovable-error-reporting.ts`
- `src/lib/share-origin.ts`
- `src/lib/utils.ts`
- `src/lib/voice-dictation.ts`
- `src/lib/whisper-worker.ts`

#### Supabase Integration, Hooks, Router & Entry Points (12 Files)
- `src/hooks/use-mobile.tsx`
- `src/integrations/supabase/auth-attacher.ts`
- `src/integrations/supabase/auth-middleware.ts`
- `src/integrations/supabase/client.server.ts`
- `src/integrations/supabase/client.ts`
- `src/integrations/supabase/previewAuthStorage.ts`
- `src/integrations/supabase/types.ts`
- `src/routeTree.gen.ts` (auto-generated)
- `src/router.tsx`
- `src/server.ts`
- `src/start.ts`
- `src/styles.css`
*(Exact verified count across `src/`: 8 + 9 + 46 + 16 + 12 = 91 files)*

---

## 7. Hosting & Deployment Matrix (Zero-Billing)

| Platform | URL / Command | Status |
| :--- | :--- | :--- |
| **GitHub Pages (24/7 Free)** | `https://saniyag704-stack.github.io/DuoRelationship/` | Live via `.github/workflows/deploy-pages.yml` (`GITHUB_PAGES=true`) |
| **Firebase Hosting (Free Spark Plan)** | `firebase.json` (`public: "dist/client"`, SPA rewrite `** -> /index.html`) | Build verified (`STATIC_SPA=true bun run build` -> `dist/client/index.html`); ready for `bunx firebase-tools deploy --only hosting` after Google auth sign-in |
| **Local Server (`D:\duo app\duo-source`)** | `http://localhost:8080/` | Running locally on port 8080 (`start-duo-server.ps1`) |
