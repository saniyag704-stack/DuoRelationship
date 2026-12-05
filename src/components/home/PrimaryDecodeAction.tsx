"use client";

import React from "react";
import { useRelationship } from "@/context/RelationshipContext";
import { ArrowRight, Heart, MessageSquareQuote, Sparkles } from "lucide-react";

function homeCopy(lang: "en" | "hinglish" | "hi") {
  if (lang === "hi") {
    return {
      pill: "कपल इमोशनल स्पेस",
      headline: "गलतफ़हमी नहीं, दिल से अपनापन चुनें।",
      subtext: "चैट का असली मतलब समझें, बोलने से पहले अभ्यास करें, और अपने रिश्ते को सुरक्षित महसूस कराएँ।",
      cta: "चैट डिकोड करें",
      ctaSub: "⚡ 8 सेकंड में दिल की बात समझें",
      sampleBtn: "Hinglish डेमो देखें",
      quickLabel: "अभी मन में क्या चल रहा है?",
      cards: [
        {
          id: "decode",
          emoji: "🥺",
          title: "Reply समझ नहीं आ रहा?",
          sub: "चैट का छिपा एहसास जानें",
          tab: "decode" as const,
          accent: "border-gold-500/25 hover:border-gold-400/50",
        },
        {
          id: "sim",
          emoji: "💬",
          title: "बात करने से पहले प्रैक्टिस",
          sub: "कपल सिम्युलेटर में अभ्यास करें",
          tab: "sync" as const,
          scrollToSim: true,
          accent: "border-rose-500/25 hover:border-rose-400/50",
        },
        {
          id: "soften",
          emoji: "🔥",
          title: "गुस्से में लिखने से पहले",
          sub: "कठोर शब्दों को प्यार में बदलें",
          tab: "rewrite" as const,
          accent: "border-amber-500/25 hover:border-amber-400/50",
        },
        {
          id: "sync",
          emoji: "🫂",
          title: "प्यार और बैटरी सिंक करें",
          sub: "डिजिटल हग व Love DNA कार्ड",
          tab: "sync" as const,
          accent: "border-emerald-500/25 hover:border-emerald-400/50",
        },
      ],
    };
  }
  if (lang === "hinglish") {
    return {
      pill: "Couple Emotional Co-Pilot",
      headline: "Galtfahmi nahi, dil se samajh chuno.",
      subtext: "Partner ke message ki asli feeling samjho, bolne se pehle practice karo, aur pyaar bachao.",
      cta: "Decode Chat Screenshot",
      ctaSub: "⚡ 8 seconds mein hidden feeling samjho",
      sampleBtn: "Try Hinglish Sample",
      quickLabel: "Abhi dil mein kya chal raha hai?",
      cards: [
        {
          id: "decode",
          emoji: "🥺",
          title: "Reply samajh nahi aa raha?",
          sub: "Cold text ke peeche ka pyaar dekho",
          tab: "decode" as const,
          accent: "border-gold-500/25 hover:border-gold-400/50",
        },
        {
          id: "sim",
          emoji: "💬",
          title: "Baat karne se pehle practice",
          sub: "Safe Couple Simulator try karo",
          tab: "sync" as const,
          scrollToSim: true,
          accent: "border-rose-500/25 hover:border-rose-400/50",
        },
        {
          id: "soften",
          emoji: "🔥",
          title: "Gusse mein bhejne se pehle",
          sub: "Message ko pyaar se soften karo",
          tab: "rewrite" as const,
          accent: "border-amber-500/25 hover:border-amber-400/50",
        },
        {
          id: "sync",
          emoji: "🫂",
          title: "Mood sync & Digital Hug",
          sub: "Emotional battery aur Love DNA",
          tab: "sync" as const,
          accent: "border-emerald-500/25 hover:border-emerald-400/50",
        },
      ],
    };
  }
  return {
    pill: "Couple Emotional Co-Pilot",
    headline: "Less guessing. More warmth.",
    subtext: "Understand what your partner really feels behind dry texts, rehearse hard talks safely, and protect your bond.",
    cta: "Decode Chat Screenshot",
    ctaSub: "⚡ Uncover hidden feelings in 8 seconds",
    sampleBtn: "Try Hinglish Sample",
    quickLabel: "What does your heart need right now?",
    cards: [
      {
        id: "decode",
        emoji: "🥺",
        title: "Confused by a cold reply?",
        sub: "Decode the real feeling behind it",
        tab: "decode" as const,
        accent: "border-gold-500/25 hover:border-gold-400/50",
      },
      {
        id: "sim",
        emoji: "💬",
        title: "Rehearse a sensitive talk",
        sub: "Practice in Couple Simulator",
        tab: "sync" as const,
        scrollToSim: true,
        accent: "border-rose-500/25 hover:border-rose-400/50",
      },
      {
        id: "soften",
        emoji: "🔥",
        title: "About to text in anger?",
        sub: "Turn heat into calm clarity",
        tab: "rewrite" as const,
        accent: "border-amber-500/25 hover:border-amber-400/50",
      },
      {
        id: "sync",
        emoji: "🫂",
        title: "Send love & check battery",
        sub: "Digital Hug & Couple Love DNA",
        tab: "sync" as const,
        accent: "border-emerald-500/25 hover:border-emerald-400/50",
      },
    ],
  };
}

export function PrimaryDecodeAction() {
  const { state, setActiveTab, openDecodeWithSample } = useRelationship();
  const copy = homeCopy(state.language);

  const handleCardClick = (tab: "decode" | "rewrite" | "sync", scrollToSim?: boolean) => {
    setActiveTab(tab);
    if (scrollToSim && typeof window !== "undefined") {
      setTimeout(() => {
        document.getElementById("simulator-module")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Hero Card — Clean, Warm, Zero Clutter */}
      <div className="relative group overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-rose-950/35 border border-gold-500/30 p-6 sm:p-8 shadow-luxury-card transition-all duration-300 hover:border-gold-400/50">
        <div className="absolute -top-12 -right-12 w-72 h-72 bg-rose-500/12 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 left-1/4 w-64 h-64 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[11px] font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              <span>{copy.pill}</span>
            </div>

            <h1 className="font-serif text-2xl sm:text-4xl text-zinc-100 font-semibold tracking-wide leading-tight">
              {copy.headline}
            </h1>

            <p className="text-sm text-zinc-300 leading-relaxed max-w-lg">
              {copy.subtext}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => openDecodeWithSample("chat-sample-1")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-obsidian-950/70 border border-gold-500/25 text-gold-200 text-xs font-medium hover:bg-gold-500/10 hover:border-gold-400/45 transition-all"
              >
                <MessageSquareQuote className="w-3.5 h-3.5 text-gold-400" />
                <span>{copy.sampleBtn}</span>
              </button>
            </div>
          </div>

          <div className="w-full md:w-auto shrink-0 flex flex-col items-center sm:items-end">
            <button
              onClick={() => setActiveTab("decode")}
              className="w-full sm:w-auto relative group/btn overflow-hidden px-6 py-4 rounded-2xl bg-gradient-to-r from-rose-500 via-gold-500 to-gold-400 text-obsidian-950 font-bold text-sm sm:text-base tracking-wide shadow-gold-glow hover:shadow-rose-glow hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-2.5 border border-gold-200/40"
            >
              <Heart className="w-5 h-5 text-obsidian-950 fill-obsidian-950 group-hover/btn:scale-110 transition-transform" />
              <span className="whitespace-nowrap">{copy.cta}</span>
              <ArrowRight className="w-5 h-5 text-obsidian-950 group-hover/btn:translate-x-1 transition-transform" />
            </button>

            <span className="text-[11px] text-zinc-400 mt-2 text-center sm:text-right">
              {copy.ctaSub}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Couple-First Instant Mood Tiles */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 px-1">
          {copy.quickLabel}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {copy.cards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardClick(card.tab, card.scrollToSim)}
              className={`text-left group rounded-2xl bg-obsidian-900/85 border ${card.accent} p-4 transition-all duration-200 hover:-translate-y-0.5 hover:bg-obsidian-850 shadow-sm`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xl" aria-hidden="true">
                  {card.emoji}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-gold-300 group-hover:translate-x-0.5 transition-all" />
              </div>
              <h2 className="text-sm font-semibold text-zinc-100 group-hover:text-gold-200 transition-colors">
                {card.title}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5 leading-snug">{card.sub}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
