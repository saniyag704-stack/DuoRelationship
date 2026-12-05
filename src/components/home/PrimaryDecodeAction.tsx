"use client";

import React, { useState } from "react";
import { useRelationship } from "@/context/RelationshipContext";
import {
  ArrowRight,
  Heart,
  MessageCircle,
  MessageSquareQuote,
  ScanEye,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type CheckInMoodId = "confused" | "talk" | "angry" | "miss" | "calm";

interface CheckInMood {
  id: CheckInMoodId;
  emoji: string;
  label: Record<"en" | "hinglish" | "hi", string>;
  empathy: Record<"en" | "hinglish" | "hi", string>;
  cta: Record<"en" | "hinglish" | "hi", string>;
  targetTab: "decode" | "rewrite" | "sync";
  scrollToSim?: boolean;
}

const CHECKIN_MOODS: CheckInMood[] = [
  {
    id: "confused",
    emoji: "🥺",
    label: {
      en: "Dry reply / Overthinking",
      hinglish: "Cold reply / Overthinking",
      hi: "रूखा जवाब / उलझन",
    },
    empathy: {
      en: "A short 'k' or silence rarely means they stopped caring — let's uncover what's beneath it.",
      hinglish: "'k' ya silence ka matlab hamesha pyaar kam hona nahi hota — aao unki asli feeling dekhein.",
      hi: "छोटे जवाब या चुप्पी का मतलब हमेशा प्यार कम होना नहीं होता — आइए असली भावना समझें।",
    },
    cta: {
      en: "Decode Their Chat Now",
      hinglish: "Decode Karke Dekho",
      hi: "चैट डिकोड करें",
    },
    targetTab: "decode",
  },
  {
    id: "talk",
    emoji: "💬",
    label: {
      en: "Want to talk gently",
      hinglish: "Baat karni hai safely",
      hi: "दिल की बात रखनी है",
    },
    empathy: {
      en: "Practice saying what's on your heart with AI Partner first so the real talk brings you closer.",
      hinglish: "Bolne se pehle AI Partner ke saath dry run karo — taaki asli baat pyaar se ho.",
      hi: "कहने से पहले AI पार्टनर के साथ अभ्यास करें ताकि असली बातचीत प्यार बढ़ाए।",
    },
    cta: {
      en: "Open Couple Simulator",
      hinglish: "Simulator Kholo",
      hi: "सिम्युलेटर खोलें",
    },
    targetTab: "sync",
    scrollToSim: true,
  },
  {
    id: "angry",
    emoji: "😤",
    label: {
      en: "Hurt or angry",
      hinglish: "Hurt ya gussa aa raha",
      hi: "आहत या नाराज़ हूँ",
    },
    empathy: {
      en: "Pause 10 seconds before hitting send. DUO keeps your truth intact while removing hurt.",
      hinglish: "Gusse mein bhejne se pehle 10 second ruko — DUO aapki baat pyaar aur izzat ke saath likhega.",
      hi: "गुस्से में भेजने से पहले 10 सेकंड रुकें — DUO आपकी बात को बिना चोट पहुँचाए साफ़ लिख देगा।",
    },
    cta: {
      en: "Soften My Message",
      hinglish: "Message Soften Karein",
      hi: "मैसेज नरम करें",
    },
    targetTab: "rewrite",
  },
  {
    id: "miss",
    emoji: "😔",
    label: {
      en: "Missing closeness",
      hinglish: "Distance lag raha hai",
      hi: "दूरी महसूस हो रही है",
    },
    empathy: {
      en: "One warm, unpressured gesture can melt days of busyness. Send a Digital Hug right now.",
      hinglish: "Ek pyaara gesture dino ki doori mita sakta hai — abhi ek Digital Hug bhejo.",
      hi: "एक प्यारा एहसास कई दिनों की दूरी मिटा सकता है — अभी डिजिटल हग भेजें।",
    },
    cta: {
      en: "Send Digital Hug 🤍",
      hinglish: "Digital Hug Bhejo 🤍",
      hi: "डिजिटल हग भेजें 🤍",
    },
    targetTab: "sync",
  },
  {
    id: "calm",
    emoji: "💛",
    label: {
      en: "Feeling loving today",
      hinglish: "Bond aur strong karna hai",
      hi: "प्यार और बढ़ाना है",
    },
    empathy: {
      en: "Great relationships are built on calm days — discover your Couple Love DNA or share today's ritual.",
      hinglish: "Acche dinon mein kiya gaya pyaar rishte ko mazboot banata hai — apna Love DNA dekho.",
      hi: "अच्छे दिनों की छोटी कोशिशें रिश्ते को अटूट बनाती हैं — अपना Love DNA देखें।",
    },
    cta: {
      en: "Explore Love DNA ✨",
      hinglish: "Love DNA Dekho ✨",
      hi: "Love DNA देखें ✨",
    },
    targetTab: "sync",
  },
];

function homeCopy(lang: "en" | "hinglish" | "hi") {
  if (lang === "hi") {
    return {
      pill: "कपल इमोशनल स्पेस · 100% प्राइवेट",
      headline: "छोटी सी ग़लतफ़हमी को प्यार से जीतें।",
      subtext: "चैट का असली मतलब समझें, गुस्से वाले शब्दों को संभालें, और हर दिन एक-दूसरे के और क़रीब आएँ।",
      primaryCta: "चैट डिकोड करें",
      sampleCta: "Hinglish डेमो देखें",
      checkInTitle: "अभी आपके दिल में क्या चल रहा है?",
      magicBeforeLabel: "पार्टनर का मैसेज:",
      magicBeforeText: '"Ok, fine. Busy hoon."',
      magicAfterLabel: "DUO दिल की समझ:",
      magicAfterText: '"नाराज़गी से ज़्यादा थकान है — 10 सेकंड का प्यार भरा भरोसा सब ठीक कर देगा 🤍"',
      suiteTitle: "DUO आपके रिश्ते के लिए क्या-क्या करता है",
    };
  }
  if (lang === "hinglish") {
    return {
      pill: "Couple Emotional Co-Pilot · Private Vault",
      headline: "Chhoti si galtfahmi ko pyaar se jeeto.",
      subtext: "Partner ke message ki asli feeling samjho, bolne se pehle practice karo, aur roz thoda aur paas aao.",
      primaryCta: "Decode Chat Screenshot",
      sampleCta: "Try Hinglish Sample",
      checkInTitle: "Abhi tumhare dil mein kya chal raha hai?",
      magicBeforeLabel: "Partner ne likha:",
      magicBeforeText: '"Ok, fine. Busy hoon."',
      magicAfterLabel: "DUO Asli Feeling:",
      magicAfterText: '"Yeh doori nahi, thakaan hai — aapka ek chhota pyaara text sab shaant kar dega 🤍"',
      suiteTitle: "Aapke Rishte Ke Liye DUO Ki 4 Shaktiyaan",
    };
  }
  return {
    pill: "Couple Emotional Co-Pilot · Private Sanctuary",
    headline: "Protect your love before a text turns into distance.",
    subtext: "Read the feeling beneath cold texts, rehearse hard conversations safely, and build a daily bond neither of you wants to live without.",
    primaryCta: "Decode Chat Screenshot",
    sampleCta: "Try Hinglish Sample",
    checkInTitle: "How is your heart feeling right now?",
    magicBeforeLabel: "Partner texted:",
    magicBeforeText: '"Ok, fine. Busy hoon."',
    magicAfterLabel: "DUO Reveals:",
    magicAfterText: '"Overwhelmed, not rejecting you — one warm 10-second check-in melts the wall 🤍"',
    suiteTitle: "Everything DUO Does For You Two",
  };
}

export function PrimaryDecodeAction() {
  const { state, setActiveTab, openDecodeWithSample } = useRelationship();
  const lang = state.language;
  const copy = homeCopy(lang);
  const [selectedMoodId, setSelectedMoodId] = useState<CheckInMoodId>("confused");

  const activeMood = CHECKIN_MOODS.find((m) => m.id === selectedMoodId) ?? CHECKIN_MOODS[0];

  const goToFeature = (tab: "decode" | "rewrite" | "sync", scrollToSim?: boolean) => {
    setActiveTab(tab);
    if (scrollToSim && typeof window !== "undefined") {
      setTimeout(() => {
        document.getElementById("simulator-module")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  };

  const superpowers = [
    {
      id: "decode",
      icon: ScanEye,
      badge: "8 sec",
      title: lang === "hi" ? "चैट एक्स-रे (Decode)" : "Psychological X-Ray",
      desc:
        lang === "hi"
          ? "स्क्रीनशॉट या मैसेज के पीछे छिपी असली भावना और सही जवाब जानें।"
          : lang === "hinglish"
          ? "Screenshot ya cold reply ke peeche ki asli feeling aur 3 magic replies paayein."
          : "Upload a screenshot or text to uncover hidden needs and loving replies.",
      accent: "border-gold-500/25 hover:border-gold-400/55",
      iconColor: "text-gold-400 bg-gold-500/10 border-gold-500/25",
      tab: "decode" as const,
    },
    {
      id: "sim",
      icon: MessageCircle,
      badge: "AI Partner",
      title: lang === "hi" ? "सेफ़ कपल सिम्युलेटर" : "Safe Couple Simulator",
      desc:
        lang === "hi"
          ? "मुश्किल बात करने से पहले हिंदी, Hinglish या English में अभ्यास करें।"
          : lang === "hinglish"
          ? "Partner se baat karne se pehle Hindi, Hinglish ya English mein dry run karein."
          : "Rehearse tough talks with AI Partner in English, Hinglish, or Hindi.",
      accent: "border-rose-500/25 hover:border-rose-400/55",
      iconColor: "text-rose-400 bg-rose-500/10 border-rose-500/25",
      tab: "sync" as const,
      scrollToSim: true,
    },
    {
      id: "rewrite",
      icon: ShieldCheck,
      badge: "Zero Ego",
      title: lang === "hi" ? "भेजने से पहले (Soften)" : "Before You Send",
      desc:
        lang === "hi"
          ? "गुस्से वाले मैसेज को बिना बात दबाए प्यार और समझदारी में बदलें।"
          : lang === "hinglish"
          ? "Gusse wale draft ko bina self-respect khoye pyaar aur clarity mein badlein."
          : "Check emotional risk & rewrite harsh texts into calm warmth.",
      accent: "border-emerald-500/25 hover:border-emerald-400/55",
      iconColor: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
      tab: "rewrite" as const,
    },
    {
      id: "sync",
      icon: Sparkles,
      badge: "Love DNA",
      title: lang === "hi" ? "बैटरी, हग और Love DNA" : "Spark, Battery & Love DNA",
      desc:
        lang === "hi"
          ? "इमोशनल बैटरी सिंक करें, WhatsApp हग भेजें और कपल कार्ड अनलॉक करें।"
          : lang === "hinglish"
          ? "Emotional battery sync karein, Digital Hug bhejein aur Love DNA paayein."
          : "Share emotional battery, send Digital Hugs, and craft Couple DNA cards.",
      accent: "border-amber-500/25 hover:border-amber-400/55",
      iconColor: "text-amber-300 bg-amber-500/10 border-amber-500/25",
      tab: "sync" as const,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Main Emotional Hero + Live Before/After Magic */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-rose-950/35 border border-gold-500/30 p-4 sm:p-6 lg:p-8 shadow-luxury-card">
        <div className="absolute -top-14 -right-14 w-72 h-72 bg-rose-500/12 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 left-1/3 w-64 h-64 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.2fr,0.9fr] gap-5 lg:gap-7 items-center">
          <div className="space-y-3.5 sm:space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[10px] sm:text-[11px] font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-gold-400 shrink-0" />
              <span>{copy.pill}</span>
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-zinc-100 font-semibold tracking-wide leading-tight">
              {copy.headline}
            </h1>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-xl">{copy.subtext}</p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveTab("decode")}
                className="relative group/btn w-full sm:w-auto justify-center px-5 sm:px-6 py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 via-gold-500 to-gold-400 text-obsidian-950 font-bold text-sm tracking-wide shadow-gold-glow hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2.5 border border-gold-200/40"
              >
                <Heart className="w-4 h-4 text-obsidian-950 fill-obsidian-950 shrink-0" />
                <span>{copy.primaryCta}</span>
                <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => openDecodeWithSample("chat-sample-dry-reply")}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-3 sm:py-3.5 rounded-2xl bg-obsidian-950/75 border border-gold-500/25 text-gold-200 text-xs sm:text-sm font-medium hover:bg-gold-500/10 hover:border-gold-400/45 transition-all"
              >
                <MessageSquareQuote className="w-4 h-4 text-gold-400 shrink-0" />
                <span>{copy.sampleCta}</span>
              </button>
            </div>
          </div>

          {/* Live "What DUO Reveals" Visual Magic Card */}
          <div className="rounded-2xl bg-obsidian-950/80 border border-gold-500/20 p-4 sm:p-5 space-y-3 shadow-inner">
            <div className="rounded-xl bg-obsidian-900/90 border border-white/5 p-3">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block mb-1">
                {copy.magicBeforeLabel}
              </span>
              <p className="text-xs sm:text-sm text-zinc-200 font-medium">{copy.magicBeforeText}</p>
            </div>

            <div className="flex justify-center">
              <span className="px-2.5 py-0.5 rounded-full bg-gold-500/15 border border-gold-500/30 text-[10px] font-semibold text-gold-300">
                ↓ DUO Insight
              </span>
            </div>

            <div className="rounded-xl bg-gradient-to-br from-rose-950/40 to-obsidian-900 border border-rose-500/25 p-3">
              <span className="text-[10px] uppercase tracking-wider text-rose-300 font-semibold block mb-1">
                {copy.magicAfterLabel}
              </span>
              <p className="text-xs sm:text-sm text-gold-100 leading-relaxed">{copy.magicAfterText}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive SumOne-Inspired Daily Heart Check-In */}
      <div className="rounded-3xl bg-obsidian-900/85 border border-gold-500/20 p-4 sm:p-5 space-y-3.5 shadow-luxury-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-300 flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
            <span>{copy.checkInTitle}</span>
          </p>
          <span className="text-[11px] text-zinc-400">1-Tap Guidance</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {CHECKIN_MOODS.map((mood) => {
            const active = mood.id === selectedMoodId;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => setSelectedMoodId(mood.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                  active
                    ? "bg-gradient-to-r from-gold-500/20 to-rose-500/20 border-gold-400 text-gold-100 shadow-sm"
                    : "bg-obsidian-950/70 border-white/10 text-zinc-300 hover:border-gold-500/30"
                }`}
              >
                <span>{mood.emoji}</span>
                <span>{mood.label[lang]}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-obsidian-950/75 border border-white/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
            {activeMood.empathy[lang]}
          </p>
          <button
            type="button"
            onClick={() => goToFeature(activeMood.targetTab, activeMood.scrollToSim)}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gold-500/15 border border-gold-400/40 text-gold-200 text-xs font-semibold hover:bg-gold-500/25 transition-all"
          >
            <span>{activeMood.cta[lang]}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Complete 4 Couple Superpowers Grid */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 px-1">
          {copy.suiteTitle}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {superpowers.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToFeature(item.tab, item.scrollToSim)}
                className={`text-left group rounded-2xl bg-obsidian-900/85 border ${item.accent} p-4 transition-all duration-200 hover:-translate-y-0.5 hover:bg-obsidian-850 shadow-sm flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${item.iconColor}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/5 text-zinc-300 border border-white/10">
                      {item.badge}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-zinc-100 group-hover:text-gold-200 transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>

                <span className="text-[11px] font-semibold text-gold-300 inline-flex items-center gap-1 pt-1">
                  <span>Open</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
