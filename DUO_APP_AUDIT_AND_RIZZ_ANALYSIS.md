# DUO App Professional Audit, Rizz Mobile Delivery Analysis & Firebase Readiness

**Workspace:** `d:\relationship duo` (synced with `D:\duo app\duo-source`)  
**Audit Scope:** Full app routes (`/`, `/decode`, `/simulator`, `/rizz`, `/view-card`, `/peace/$id`), Rizz ("Ridge") partner mobile photo + song delivery flow, static/type/lint verification, aur Firebase Hosting Spark readiness.  
**Policy:** Existing UI aur features me koi design change nahi kiya gaya — sirf 2 genuine Rizz reliability bugs fix kiye gaye.

---

## 1. Executive Summary

- **Codebase & Build Health:**
  - `bun run src/lib/duo-assets.test.ts` -> **Exit 0** (both workspaces)
  - `bunx tsc --noEmit` -> **Exit 0** (both workspaces)
  - `eslint` on modified Rizz files (`src/lib/duo-upload.ts`, `src/components/duo-card.tsx`) -> **Exit 0**
  - Full-repo `eslint .` me pre-existing formatting (`prettier/prettier`) diffs UI primitives/older files me maujood hain, jabki **non-Prettier ESLint logic errors = 0**.
  - Static SPA build (`STATIC_SPA=true bun run build` for Firebase) & GitHub Pages build (`GITHUB_PAGES=true bun run build`) verify kiye gaye.
- **Preset Track Health Check:**
  - `SONG_LIBRARY` ke teeno tracks (`SoundHelix-Song-3.mp3`, `SoundHelix-Song-8.mp3`, `SoundHelix-Song-11.mp3`) live HTTP `HEAD` check me `HTTP 200` (`audio/mpeg`) return karte hain.

---

## 2. Rizz ("Ridge") Partner Mobile Delivery — Deep Analysis

User question: *"Agar koi couple Rizz se card banake partner ke phone par share kare, toh kya partner ke mobile me chosen gallery photo + chosen song dono jaate hain aur proper chalte hain?"*

### Case A: Couple chooses 1–6 Gallery Photos + a Preset Song (`Lo-Fi Bliss`, `Golden Hour`, `Midnight Serenade`)
- **Photos kaise travel karti hain:**
  - Agar Supabase configured ho toh compressed images upload hoti hain aur short `?id=...` DB row se serve hoti hain.
  - Bina cloud database ke (static GitHub Pages / Firebase Hosting par): `encodeGalleryImagesForLink` (`src/lib/duo-upload.ts`) user ki har chosen image ko chhote square WebP thumbnails me compress karta hai aur `stripWebpHeader` + `packPhotosIntoHash` (`src/lib/duo-link.ts`) unhe URL ke `#p=v:...` fragment me encode karta hai.
  - Jab partner apne mobile browser me link kholta hai, `decodeCardFromSearch` hash ko unpack karke `rebuildWebpDataUrl` se `data:image/webp;base64,...` images wapas banata hai aur memory carousel me dikhata hai.
- **Preset Song kaise travel aur play hota hai:**
  - Chosen preset track ID (`s=0`, `s=1`, `s=2`) URL query params me jata hai.
  - Partner ke phone par **`TAP TO ENTER & LISTEN`** button click karne par hi permanently mounted `<audio>` element par `.play()` call hota hai (iOS Safari / Chrome Android autoplay policy ke compliant).

### Case B: Important Honest Limitation — Custom Uploaded MP3/Audio Files (Static Hosting Without Cloud DB)
- **Creator Preview (`Preview Partner View`):** Custom uploaded MP3/WAV/M4A file aur custom videos session `blob:` URL se turant play hote hain.
- **Cross-Device Partner Share (Static GitHub Pages / Firebase Hosting):** Multi-megabyte binary MP3/video files static URL string ke andar embed nahi ki ja sakti hain. Isliye partner link me custom song ka **title** (`an=...`) aur preset **Golden Hour (`s=1`)** fallback track jata hai. Jab tak Supabase (`duo_cards` + private `duo-cards` bucket) ya Firebase Storage/Firestore connect na ho, multi-MB custom MP3 files do alag phones ke beech automatically transfer nahi hoti hain.
- **Link Length Note (Multiple Photos):** Bina cloud DB ke jitni zyada gallery photos choose hongi (e.g., 2 photos vs 6 photos), `#p=v:...` fragment utna lamba hoga (~2,260 chars for 2 compressed WebP photos se ~4k–8k chars tak for 6 photos). Short `?id=...` (~75 chars) links tabhi possible hain jab Supabase/Firebase database row save kare.

---

## 3. Two Real Bugs Found & Fixed in Rizz

1. **Bug 1 — Silent Audio Failure if `<audio>` Errors or Stalls After Tap (`src/components/duo-card.tsx`):**
   - **Problem:** Pehle `PartnerView` me `<audio>` par koi `onError` handler ya load-stall timeout nahi tha. Agar kisi phone/network par external MP3 CDN stall ya protocol error (`ERR_HTTP2_PROTOCOL_ERROR` / mobile carrier hiccup) deta, toh partner ke `"TAP TO ENTER"` dabane ke baad music silence me atka reh sakta tha aur WebAudio ambient pad fallback trigger nahi hota tha.
   - **Fix:**
     - `PartnerView` me `<audio>` par `onError` handler add kiya gaya jo `entered` state ke baad WebAudio warm ambient pad (`startAmbientFallback(true)`) start karta hai.
     - `enter()` gesture ke andar `audio.play()` ko `5500ms` `Promise.race` timeout + readiness check (`a.error || a.readyState === 0`) ke saath wrap kiya gaya, aur ambient fallback fallback me `setPlaying(true)` update hota hai.
2. **Bug 2 — Gallery Photo Drop on Mobile WebViews Where `createImageBitmap` Fails (`src/lib/duo-upload.ts`):**
   - **Problem:** `encodeGalleryImagesForLink` sirf `createImageBitmap(file)` par depend karta tha; kuch older mobile WebViews ya specific image formats par `createImageBitmap` fail hone par photo silently skip ho sakti thi.
   - **Fix:** `loadDrawableImage(file)` helper add kiya gaya jo pehle `createImageBitmap` try karta hai aur failure par automatically `HTMLImageElement` + `URL.createObjectURL(file)` fallback use karke canvas par draw karta hai.

---

## 4. Feature-by-Feature Route Audit & Live Mobile Sweep (`390x844` on GitHub Pages)

| Feature / Route | Status | Verified Capabilities & Live Browser Evidence |
| :--- | :--- | :--- |
| **Home (`/`, `src/routes/index.tsx`)** | Verified | `390x844` mobile layout (`overflowsCount: 0`), Couple Names & Hinglish/English/Hindi support, 5 Daily Check-In moods update 1-Tap Guidance + CTA, Daily Micro-Habit visible, real activity Pulse renders cleanly. |
| **Decode (`/decode`, `src/routes/decode.tsx`)** | Verified | `"Try Demo (2 Chats)"` sequential `Tesseract.js` OCR (`whatsapp-part-1.png` + `whatsapp-part-2.png`, 289 chars) + `"Decode All 2 Screenshots"` -> `"Galti Kahan Hui · Honest Chat Read"` (`Dono Ki Galti`, `Turning Point in Chat`, `Partner's Side`, `Your Side`, `Practical Verdict`, `The Trap`, `Next Move Reply`) renders with zero overlap. Note: GitHub Pages static host returns fallback 404 before client SPA renders deep route URLs directly (expected for GH Pages; Firebase `firebase.json` rewrite avoids this). |
| **Simulator (`/simulator`, `src/components/sync/ConversationSimulator.tsx`)** | Verified | All 6 scenarios (`Cancelled Plans` to `Feeling Unheard`), `Hurt · Angry Mode`, `Warmth 24%` meter, and `Couple Feeling Coach · Clear Answers` (3 response cards) render cleanly on mobile with zero overflow. |
| **Rizz (`/rizz`, `src/routes/rizz.tsx`, `src/components/duo-card.tsx`)** | Fixed & Verified | Uploaded 2 gallery PNGs + selected `Golden Hour` -> generated compact share link (`1745` chars). Fresh tab at `390x844` showed `"Private Invitation"` + `"Chosen for you: 🌅 Golden Hour"` + `"📸 2 selected photos inside"` -> clicking `"TAP TO ENTER & LISTEN"` streamed `SoundHelix-Song-8.mp3` (HTTP `206`), rendered both decoded `data:image/webp;base64,...` slides (`340.8 x 340.8px`), typewriter message, and `06d 23h 58m` countdown cleanly. |
| **Recipient Views (`/view-card`, `/peace/:id`)** | Verified | Never returns a dead-end error screen: fetches stored card first -> falls back to compact URL decode (`decodeCardFromSearch`) -> falls back to preset defaults. |

---

## 5. Firebase Hosting Deployment Readiness (Spark Plan / Zero-Billing)

- `firebase.json` already repository root par configured hai:
  - `"public": "dist/client"`
  - `"rewrites": [{ "source": "**", "destination": "/index.html" }]`
- `STATIC_SPA=true bun run build` `dist/client/index.html` generate karta hai jo pure static SPA ke roop me Firebase Hosting ke **Spark (Free)** plan par bina billing ke host ho sakta hai.
- **Pending Step to Publish on Firebase:** CLI deployment (`bunx firebase-tools deploy --only hosting`) ke liye user ko apne Google account se `firebase-tools login` complete karna hoga (OAuth / PKCE authentication), jiske baad Firebase Project link hokar live `https://<project-id>.web.app` link generate ho sakta hai. Tab tak `https://saniyag704-stack.github.io/DuoRelationship/` 24/7 zero-billing GitHub Pages par live hai.
