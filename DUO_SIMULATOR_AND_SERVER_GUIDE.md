# DUO App — Persistent Server, Simulator & Voice Mic Documentation

Is file me **DUO (`D:\duo app\duo-source`)** par kiye gaye sabhi **Simulator + Voice-to-Text Mic** updates, live links, background server setup, aur aage update karne ke liye complete reference saved hai.

---

## 1. Live URLs & Always-On Server

- **Home:** http://localhost:8080/
- **Decode:** http://localhost:8080/decode
- **Safe Conversation Simulator:** http://localhost:8080/simulator
- **Apology Rizz & DUO Card:** http://localhost:8080/rizz

### Server Hamesha Chalta Rahe (Persistent Background Setup)
- **App Root:** `D:\duo app\duo-source`
- **Launcher Script:** `D:\relationship duo\start-duo-server.ps1`
- **Windows Auto-Start Task:** `DUO-App-Server-8080` (Windows logon par automatically `start-duo-server.ps1` chalata hai, aur abhi detached hidden background process ke roop me port `8080` par active hai — chat band hone par bhi server band nahi hota).
- **Server Logs:** `D:\duo app\duo-source\.duo-server.log` aur `D:\duo app\duo-source\.duo-server.err.log`

#### Manual Commands (agar kabhi check ya restart karna ho)
```powershell
# Check karein ki port 8080 par server chal raha hai ya nahi:
Get-NetTCPConnection -LocalPort 8080 -State Listen

# Agar band ho to start karne ke liye:
powershell -ExecutionPolicy Bypass -File "D:\relationship duo\start-duo-server.ps1"

# Production build & verify:
Set-Location "D:\duo app\duo-source"
node "node_modules\typescript\bin\tsc" --noEmit
node "node_modules\vite\bin\vite.js" build
```

---

## 2. Simulator Feature Updates (`/simulator`)

1. **Multilingual Conversation & Couple Psychology Engine (`D:\duo app\duo-source\src\lib\duo-simulator.ts`)**
   - **Languages:** `Auto`, `English`, `Hinglish`, `हिन्दी` (`detectSimLanguage`).
   - **6 Scenarios:** Cancelled Plans (`plans`), Late Replies (`replies`), Do You Still Love Me? (`reassurance`), Trust & Clarity (`trust`), Forgotten Special Day (`forgotten_date`), Feeling Unheard (`listening`).
   - **Couple Psychology Signal Analyzer (`analyzeUserPsychology`):** Har user message ko Gottman / EFT psychology signals (empathy/validation, accountability, reassurance, concrete repair action, family/work/tiredness/protect-feelings reasons, minimizing, defensiveness/blame, warm openers) aur active category ke hisaab se analyze karta hai — ek generic line repeat karne ke bajay har category aur chat context ke mutabik unique partner reply + coaching guidance deta hai.
   - **Partner Mood & Warmth System:** Mood transitions (`hurt` → `guarded` → `softening` → `connected`) aur live `0–100%` Warmth meter.
   - **Couple Feeling Coach:** Har turn par latest chat context padhkar partner ke dil ki feeling, jawab dene ka sahi psychological tarika, aur localized suggested replies (`Copy`, `Edit`, `Send`).

2. **Simulator UI (`D:\duo app\duo-source\src\components\sync\ConversationSimulator.tsx` & `D:\duo app\duo-source\src\routes\simulator.tsx`)**
   - Language switcher, scenario chips, **Ask partner's question** custom input, live chat bubbles, AI typing indicator, coaching nudge strip, aur **Log Practice** (`localStorage` key `duo_simulator_practice_logs` + `canvas-confetti` + `sonner` toast).
   - **Theme Tokens (`D:\duo app\duo-source\src\styles.css`):** `@theme inline` ke andar `obsidian-950..600`, `gold-100..700`, `rose-100..900`, aur `--shadow-luxury-card` / `--shadow-rose-glow` add kiye gaye.
   - **Dependencies (`D:\duo app\duo-source\package.json`):** `canvas-confetti` aur `@types/canvas-confetti`.

---

## 3. Live Multilingual Voice-to-Text Mic System

Dono typing inputs par **Mic toggle button** (`VoiceMicButton`) aur live **sound-level meter** (`VoiceListeningStatus`) lagaya gaya hai:
- **Reply Composer Box** (apna jawab bolkar likhne ke liye)
- **Partner's Question Box** (`Ask partner's question` kholne par partner ka sawaal bolkar likhne ke liye)

### Kaise Kaam Karta Hai
1. **Browser Engine (`D:\duo app\duo-source\src\lib\voice-dictation.ts`):**
   - Pehle `navigator.mediaDevices.getUserMedia` se mic permission aur live audio level meter (`AudioContext` + `AnalyserNode`) start hota hai.
   - Chrome/Edge jaise browsers me native `SpeechRecognition` (`en-IN` / `hi-IN` / `en-US`) chalta hai.
   - Embedded WebViews / Chromium tabs me jahan `SpeechRecognition` `500ms` me start nahi hota, wahan system automatically **16kHz PCM WAV live streaming** (`POST /__duo-stt`) par switch ho jaata hai (`sessionStorage` me `duo_stt_preferred_mode = "local"` save karke agli click par `0ms` startup deta hai).
   - **Live Streaming + Anti-Hallucination:** Bolte waqt har `~550ms` par live interim preview input box ko update karta hai, aur `1.1s` pause par sentence commit hota hai. Adaptive room noise threshold + `no_speech` filtering ki wajah se silence/noise par galat words nahi likhe jaate.
   - Reply box aur Partner Question box ke sessions isolated (`sessionStateRef`) hain taaki ek box ka late chunk doosre me mix na ho.

2. **Local Dev Speech Bridge (`D:\duo app\duo-source\vite-dev-stt.ts` + `D:\duo app\duo-source\vite.config.ts`):**
   - Sirf Vite dev server (`apply: "serve"`) par `POST /__duo-stt` endpoint chalata hai (production Nitro/Cloudflare build par koi impact nahi).
   - Persistent Python worker (`SpeechRecognition` `recognize_google` + offline `faster-whisper` `base` fallback):
     - `Auto` → `en-IN` (English + Roman Hinglish) with `hi-IN` retry
     - `Hinglish` → `en-IN` (English + Roman Hinglish)
     - `हिन्दी` (`Hindi`) → `hi-IN` (Devanagari Hindi)
     - `English` → `en-US`
   - Python dependencies installed on machine: `SpeechRecognition`, `faster-whisper`, `av`, `numpy`.

---

## 4. Aage Updates Karne Ke Liye Quick Map

| Kaam | File Path |
| :--- | :--- |
| Partner replies, topics, feelings & answers logic | `D:\duo app\duo-source\src\lib\duo-simulator.ts` |
| Simulator layout, mic buttons, coach UI | `D:\duo app\duo-source\src\components\sync\ConversationSimulator.tsx` |
| Chat Decoder UI, Visual Meters & PNG Vibe Card | `D:\duo app\duo-source\src\routes\decode.tsx` |
| Chat Decoder Gemini/Hinglish schema & local fallback | `D:\duo app\duo-source\src\lib\couple-analysis.ts` |
| Chat Decoder server function (Gemini + fallback) | `D:\duo app\duo-source\src\lib\decode-server.ts` |
| Simulator route & practice logging | `D:\duo app\duo-source\src\routes\simulator.tsx` |
| Voice capture, VAD noise gate & streaming client | `D:\duo app\duo-source\src\lib\voice-dictation.ts` |
| Local Hindi/Hinglish/English STT bridge | `D:\duo app\duo-source\vite-dev-stt.ts` |
| Theme tokens (`obsidian`, `gold`, `rose`) | `D:\duo app\duo-source\src\styles.css` |
| Product spec (keep synced with changes) | `D:\duo app\duo-source\BUILD_SPEC.md` |

### Optional: Gemini AI Decoding + DUO Card Cloud Persistence
- **Chat Decoder (`/decode`):** Bina kisi API key ke bhi local Hinglish/English/Hindi fallback par poori tarah kaam karta hai (`fight_tension` aur `happy_connection` auto-mood, Visual Meter, Next Move Reply, Vibe Card PNG download). Agar cloud Gemini Vision/JSON decoding chahiye to `D:\duo app\duo-source\.env` mein `GEMINI_API_KEY` set karein (dekhein `.env.example`).
- **DUO Card Cloud Storage:** Abhi `D:\duo app\duo-source\.env` configured nahi hai (isliye DUO Card preset photos/track fallback link banata hai). Agar cloud upload + 7-day DB cards chahiye to `D:\duo app\duo-source\.env.example` ko `.env` me copy karke Supabase keys daalein, `supabase/migrations/` SQL run karein, aur public `duo-cards` bucket banayein.
