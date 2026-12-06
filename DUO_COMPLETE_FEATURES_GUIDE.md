# DUO — Complete Features & Architecture Guide

Yeh document **DUO (`D:\duo app\duo-source`)** par ab tak banaye gaye aur upgrade kiye gaye sabhi features, routes, real-data tracking, voice dictation, server setup, aur file map ka complete reference hai.

---

## 1. App Shell & Navigation (`src/components/app-shell.tsx`)

- **Brand Header:** `DUO 💛 COUPLES` badge (Matte Obsidian `#0B0B0B` + Brushed Champagne Gold `#F1E5AC` theme, `Space Grotesk` + `Inter`).
- **4 Primary Routes:**
  1. **Home (`/`)** — Couple Emotional Co-Pilot dashboard
  2. **Decode (`/decode`)** — Auto-Mood Chat Decoder + Screenshot OCR
  3. **Simulator (`/simulator`)** — Safe Conversation Simulator + Psychology Coach + Live Voice Mic
  4. **Rizz (`/rizz`)** — Apology Rizz Scripts + DUO Peace Card Creator
- **Recipient Routes:** `/view-card?id=...`, `/peace/:id`, and Home `?view=card` / `?card=true` / `?id=...` (`SharedCardGate`).

---

## 2. Homepage Features (`/`, `src/routes/index.tsx`)

1. **Personalized Greeting + Inline Couple Names Editor:**
   - Default greeting `Hey Couple 👋` dikhta hai jab tak user names save na kare.
   - **Add Names / Edit Names** button se user apna naam (`Your Name`) aur partner ka naam (`Partner's Name`) likhkar save kar sakta hai (`localStorage` key: `duo_couple_names_v1`).
   - Saved names turant **Greeting**, **Daily Micro-Habit**, aur **Shared Ritual Invite** par live reflect hote hain.

2. **Live Language Switcher (`Hinglish` | `English` | `हिन्दी`):**
   - Homepage ka copy, Daily Check-In moods, Daily Micro-Habits, Emotional Alignment status, aur Shared Ritual Invite live selected language me switch hote hain.

3. **Zero Dummy Data + Real Activity Tracking (`src/lib/duo-activity.ts`):**
   - Initial load par koi fake `88%` ya dummy stats nahi dikhte (`DUO_ACTIVITY_STORAGE_KEY = "duo_real_activity_v1"`).
   - User jab real actions karta hai (`/decode` analysis, `/simulator` practice log, `/rizz` script/card, ya Daily Micro-Habit / Shared Ritual complete), tabhi stats aur alignment score update hote hain:
     - **Emotional Alignment Meter (`src/components/emotional-alignment-meter.tsx`):** Shuru me `"Your Couple Bond Pulse Is Ready ✨"` empty state dikhata hai; real activity ke baad Gold-Rose-Emerald SVG progress ring, `Clarity`, `Healed`, aur `Streak` dikhata hai.
     - **Quick Stats & Recent Moments (`src/components/home/QuickStatsRow.tsx`):** Tabhi visible hota hai jab real user activity exist kare (`Chats Decoded`, `Messages Softened`, `Moments Healed`, `Mindful Streak`, plus `Recent Moments` log).
     - **Couple Love DNA (`src/components/weekly-vibe-report.tsx`):** Real activity unlock hone se pehle `"Preview"` state dikhata hai; unlock hone ke baad Archetype card (`The Calm Anchor & The Passionate Storm` etc.) aur portal Story Card modal with Copy Share Text deta hai.

4. **Emotional Hero + Before/After Reveal Card:**
   - `"What DUO Reveals"` interactive comparison card aur quick Decode launch CTAs (`/decode`).

5. **Interactive Daily Heart Check-In (5 Moods):**
   - `Dry reply / Overthinking`, `Want to talk gently`, `Hurt or angry`, `Missing closeness`, `Feeling loving today`.
   - Har mood par 1-tap empathetic reflection aur direct route CTA (`/decode`, `/simulator`, ya `/rizz`).

6. **4 Couple Superpowers Grid:**
   - Direct navigation cards for Decode, Simulator, Rizz, aur DUO Peace Card.

7. **Daily Micro-Habit / Relationship Vitamin (`src/components/daily-micro-habit-card.tsx`):**
   - 5 localized couple habits (`en`, `hinglish`, `hi`), **Rotate** button, **Confetti** completion toggle, expandable *"Why this works"* psychology note, aur **Share Ritual Modal** (WhatsApp, Instagram, Telegram, X, Facebook, Native Share, Copy Text, aur **1080×1350 PNG Story Card** download).

8. **Shared Couple Ritual Invite (`src/components/shared-ritual-view.tsx`):**
   - Inline Home par aur shareable link (`/?t=...&m=...&lang=...&from=...&to=...`) kholne par dedicated invite screen dikhata hai — confetti accept button, WhatsApp `"I'm In 🤍"` reply, aur Open Full DUO App reset ke saath.

---

## 3. Chat Decoder (`/decode`, `src/routes/decode.tsx`)

1. **Dual Input (Text + Screenshot OCR):**
   - **Paste Text:** WhatsApp/Instagram chat paste karein.
   - **Upload Screenshot:** Browser-side `Tesseract.js` OCR (English + Hindi) with dark-mode contrast preprocessing, left/right bubble `Partner:` / `You:` turn extraction, preview thumbnail, editable extracted text, 12 MB limit, aur **Try Demo Screenshot** button.

2. **Server + Local Analysis (`src/lib/decode-server.ts` & `src/lib/couple-analysis.ts`):**
   - TanStack `createServerFn` (`decodeChatWithServer`) Gemini structured JSON + screenshot vision (`GEMINI_API_KEY` set hone par) use karta hai, aur bina API key ke schema-identical local Hinglish/English/Hindi engine par fallback karta hai.
   - **Auto-Mood Detection:** Manual mood select karne ki zaroorat nahi — chat ke context se automatically `fight_tension` ya `happy_connection` detect hota hai.
   - **Strict Language Mirroring & Safety:** Chat ki language (`hinglish` | `english` | `hindi`) mirror hoti hai, gender-neutral tone rehta hai, koi toxic labels (`"Red Flag"`, `"Toxic"`, `"Narcissist"`) nahi use hote, aur self-harm/threat signals par calm `safety_note` dikhta hai.

3. **Result Views:**
   - **`fight_tension`:** Visual Balance Bar (Tension/Heat vs Connection Scope), Emotional Mirror, The Trap, Next Move Reply + Copy, Relationship Takeaway, aur **"Fix This in Apology Rizz ⚡"** (`/rizz?intensity=deep&style=mature`).
   - **`happy_connection`:** Warmth & Closeness Meter, Hidden Gem in Chat, Next Spark Idea, Next Move Reply + Copy, aur Shareable **Couple Vibe Card** (Copy, Share, **PNG Download**).

---

## 4. Safe Conversation Simulator (`/simulator`)

- **Files:** `src/components/sync/ConversationSimulator.tsx`, `src/lib/duo-simulator.ts`, `src/routes/simulator.tsx`.
- **Languages:** `Auto`, `English`, `Hinglish`, `हिन्दी` (`detectSimLanguage`).
- **6 Scenarios + Custom Partner Question:**
  - `plans` (Cancelled Plans), `replies` (Late Replies), `reassurance` (Do You Still Love Me?), `trust` (Trust & Clarity), `forgotten_date` (Forgotten Special Day), `listening` (Feeling Unheard), plus **Ask partner's question** custom input.
- **Couple Psychology Signal Analyzer (`analyzeUserPsychology`):**
  - Gottman / EFT signals (empathy, accountability, reassurance, concrete repair, minimizing, defensiveness) ke basis par partner mood (`hurt` → `guarded` → `softening` → `connected`) aur `0–100%` Warmth meter live update hota hai.
- **Couple Feeling Coach:**
  - Partner ki underlying feeling, jawab dene ka sahi tarika, localized suggested replies (`Copy`, `Edit`, `Send`), aur **Log Practice** (`duo_simulator_practice_logs` + `duo-activity.ts` + confetti).
- **Live Multilingual Voice-to-Text Mic (`src/lib/voice-dictation.ts` + `vite-dev-stt.ts`):**
  - Reply composer aur Partner Question box dono par mic toggle + live sound-level bar.
  - Native `SpeechRecognition` + `500ms` watchdog fallback to local `POST /__duo-stt` (`en-IN` / `hi-IN` / `en-US`, `SpeechRecognition` Google + offline `faster-whisper` fallback, adaptive noise gate).

---

## 5. Apology Rizz & DUO Peace Card (`/rizz`, `/view-card`, `/peace/:id`)

- **Apology Rizz (`src/routes/rizz.tsx`):**
  - **Tone × Intensity:** `Cute` / `Mature` / `Dramatic` × `Mild` / `Deep Conflict` live scripts.
  - **Multi-platform Share:** WhatsApp, Instagram Direct, Snapchat + **Copy & Open WhatsApp**.
- **DUO Peace Card (`src/components/duo-card.tsx`, `src/lib/duo-assets.ts`, `src/lib/duo-link.ts`, `src/lib/duo-upload.ts`):**
  - Up to 6 photos/videos upload (client-side compression + Supabase `duo-cards` 7-day signed URL, ya seamless preset/data-URL fallback) + Music presets (`Lo-Fi Bliss`, `Golden Hour`, `Midnight Serenade`, ya custom MP3/WAV/M4A upload + WebAudio ambient pad fallback).
  - Recipient experience: **"TAP TO ENTER"** gateway (iOS/browser audio unlock), typewriter apology, memory carousel, aur 7-day self-destruct countdown.

---

## 6. Key File Map (`D:\duo app\duo-source`)

| Feature / Area | File Path |
| :--- | :--- |
| App Shell & Header/Nav | `D:\duo app\duo-source\src\components\app-shell.tsx` |
| Homepage Dashboard & Couple Names | `D:\duo app\duo-source\src\routes\index.tsx` |
| Real User Activity Tracker | `D:\duo app\duo-source\src\lib\duo-activity.ts` |
| Daily Micro-Habit + PNG Share | `D:\duo app\duo-source\src\components\daily-micro-habit-card.tsx` |
| Emotional Alignment Meter | `D:\duo app\duo-source\src\components\emotional-alignment-meter.tsx` |
| Quick Stats & Recent Moments | `D:\duo app\duo-source\src\components\home\QuickStatsRow.tsx` |
| Couple Love DNA Report | `D:\duo app\duo-source\src\components\weekly-vibe-report.tsx` |
| Shared Ritual Invite View | `D:\duo app\duo-source\src\components\shared-ritual-view.tsx` |
| Chat Decoder UI + OCR | `D:\duo app\duo-source\src\routes\decode.tsx` |
| Chat Decoder Server + Gemini | `D:\duo app\duo-source\src\lib\decode-server.ts` |
| Bilingual / Hinglish Analysis Engine | `D:\duo app\duo-source\src\lib\couple-analysis.ts` |
| Safe Conversation Simulator UI | `D:\duo app\duo-source\src\components\sync\ConversationSimulator.tsx` |
| Couple Psychology Engine | `D:\duo app\duo-source\src\lib\duo-simulator.ts` |
| Voice Dictation & Dev STT Bridge | `D:\duo app\duo-source\src\lib\voice-dictation.ts`, `D:\duo app\duo-source\vite-dev-stt.ts` |
| Apology Rizz & DUO Card | `D:\duo app\duo-source\src\routes\rizz.tsx`, `D:\duo app\duo-source\src\components\duo-card.tsx` |
| Theme & Server Config | `D:\duo app\duo-source\src\styles.css`, `D:\duo app\duo-source\vite.config.ts` |
| Full Product Spec | `D:\duo app\duo-source\BUILD_SPEC.md` |

---

## 7. Server, GitHub & Zero-Billing Live Links

- **GitHub Repository (`main`):** https://github.com/saniyag704-stack/DuoRelationship (`.github/workflows/deploy-pages.yml` + `firebase.json` included)
- **GitHub Pages (24/7 Zero-Billing):** `https://saniyag704-stack.github.io/DuoRelationship/` (Enable once in Repo Settings → Pages → Source: GitHub Actions)
- **Firebase Hosting (Free Spark Plan, Zero-Billing):** `firebase.json` configured for `dist/client` static SPA (`STATIC_SPA=true`)
- **Temporary Live Link (active while PC + tunnel run):** `https://ipod-situations-node-privilege.trycloudflare.com`
- **Local Always-On Server:** `http://localhost:8080/` (Launcher: `D:\relationship duo\start-duo-server.ps1`, Windows Task: `DUO-App-Server-8080`)
- **Live Share Links Guide:** Dekhein [`DuoRelationship/LIVE_LINK.md`](file:///d:/relationship%20duo/DuoRelationship/LIVE_LINK.md)
