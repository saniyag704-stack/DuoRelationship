# 🌐 DUO — Links, GitHub & Zero-Billing 24/7 Hosting

## 📂 GitHub Repository (Updated Full DUO App):
- 🔗 **GitHub Repo:** https://github.com/saniyag704-stack/DuoRelationship
- 🌿 **Branch:** `main`
- ✅ Ab is repo me updated DUO app (Homepage + Couple Names + Zero Dummy Data + Chat Decoder OCR + Safe Conversation Simulator + Multilingual Voice Mic + Apology Rizz + DUO Peace Card) aur sabhi `.md` documentation files synced hain.

---

## 🆓 Permanent 24/7 Hosting Links (Zero Billing / PC Band Hone Par Bhi Live)

### 1. GitHub Pages (100% Free Forever — Zero Billing, Auto-Updates on `git push`)
- 🔗 **URL:** https://saniyag704-stack.github.io/DuoRelationship/
- ⚙️ **Workflow Ready:** `.github/workflows/deploy-pages.yml` repo me add ho chuka hai (har `git push` par static SPA build banakar automatically deploy karta hai).
- 👆 **1-Time Setup (5 Seconds):** GitHub repo me **Settings → Pages → Build and deployment → Source** ko **GitHub Actions** par set karein — uske baad hamesha 24/7 live chalega (bina kisi card/billing ke).

### 2. Firebase Hosting — Free Spark Plan (Zero Billing, No Server Needed)
- 🔗 **URL Pattern:** `https://<your-firebase-project-id>.web.app/`
- ⚙️ **Config Ready:** `firebase.json` repo me add ho chuka hai (`public: "dist/client"` + SPA rewrite `** -> /index.html`, zero paid Cloud Functions, zero Blaze plan required).
- 🚀 **Deploy Commands (1-Time Login ke baad):**
  ```powershell
  Set-Location "d:\relationship duo"
  $env:STATIC_SPA = "true"
  node "node_modules\vite\bin\vite.js" build
  npx -y firebase-tools@latest login
  npx -y firebase-tools@latest init hosting   # apna existing free Spark project select karein (overwrite firebase.json = No)
  npx -y firebase-tools@latest deploy --only hosting
  ```

---

## 💻 Current Local Server + PC-On Live Link (`D:\duo app\duo-source`)
- 🔗 **Temporary Public Link (jab tak PC + tunnel on hain):** https://ipod-situations-node-privilege.trycloudflare.com
- 🔗 **Local Home:** http://localhost:8080/
- 🔗 **Local Simulator:** http://localhost:8080/simulator
- 📄 **Complete Features Guide:** `D:\relationship duo\DUO_COMPLETE_FEATURES_GUIDE.md`
- 📄 **Simulator & Server Guide:** `D:\relationship duo\DUO_SIMULATOR_AND_SERVER_GUIDE.md`
- 🚀 **Server Launcher:** `D:\relationship duo\start-duo-server.ps1` (Auto-start task: `DUO-App-Server-8080`)
