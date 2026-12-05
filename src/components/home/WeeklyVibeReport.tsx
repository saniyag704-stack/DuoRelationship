"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRelationship } from "@/context/RelationshipContext";
import { CoupleVibeCard } from "@/types";
import { Sparkles, Share2, ShieldCheck, Heart, Check, ArrowRight, Eye } from "lucide-react";
import { COUPLE_VIBE_ARCHETYPES } from "@/lib/constants";

export function WeeklyVibeReport() {
  const { state, hasRealActivity, setActiveTab } = useRelationship();
  const [selectedCard, setSelectedCard] = useState<CoupleVibeCard | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const activeCard: CoupleVibeCard | null =
    state.unlockedVibeCards.length > 0
      ? state.unlockedVibeCards[0]
      : hasRealActivity
      ? COUPLE_VIBE_ARCHETYPES[0]
      : null;

  const previewArchetype = COUPLE_VIBE_ARCHETYPES[0];
  const lang = state.language;

  const handleCopyCard = () => {
    if (!selectedCard) return;
    const textToCopy = `✨ DUO Love DNA Archetype: ${selectedCard.archetype}
"${selectedCard.quote}"
Relationship Superpower: ${selectedCard.superpower}
Harmony Score: ${selectedCard.harmonyScore}%
Calibrated via DUO Emotional Co-Pilot (100% Private)`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-obsidian-900/90 border border-gold-500/20 p-4 sm:p-6 shadow-luxury-card backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-rose-400" />
            {lang === "hi"
              ? "साप्ताहिक कपल वाइब कार्ड"
              : lang === "hinglish"
              ? "Couple Love DNA Card"
              : "Shareable Couple Love DNA"}
          </span>
          <h4 className="font-serif text-lg sm:text-xl text-zinc-100 font-medium mt-0.5">
            {activeCard
              ? activeCard.archetype
              : lang === "hi"
              ? "आपकी जोड़ी का असली अंदाज़ जानें ✨"
              : lang === "hinglish"
              ? "Apni Jodi Ka Love Archetype Pao ✨"
              : "Discover Your Couple Archetype ✨"}
          </h4>
        </div>

        {activeCard && (
          <button
            onClick={() => setSelectedCard(activeCard)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-500/15 border border-gold-500/30 text-gold-300 text-xs font-medium hover:bg-gold-500/25 transition-all"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Card</span>
          </button>
        )}
      </div>

      {activeCard ? (
        <div className="relative rounded-2xl overflow-hidden border border-gold-500/25 bg-gradient-to-br from-obsidian-850 via-obsidian-900 to-rose-950/35 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-zinc-300 italic">"{activeCard.tagline}"</p>
            <span className="px-2.5 py-1 rounded-full bg-gold-500/15 border border-gold-400/30 text-gold-300 text-xs font-semibold">
              {activeCard.harmonyScore}% Harmony
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="bg-obsidian-950/60 rounded-xl p-3 border border-white/5">
              <span className="text-gold-400 font-medium block mb-0.5">⚡ Superpower</span>
              <p className="text-zinc-300 leading-relaxed">{activeCard.superpower}</p>
            </div>
            <div className="bg-obsidian-950/60 rounded-xl p-3 border border-white/5">
              <span className="text-rose-300 font-medium block mb-0.5">🌱 Growth Edge</span>
              <p className="text-zinc-300 leading-relaxed">{activeCard.growthEdge}</p>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Zero private chats exposed
            </span>
            <button
              onClick={() => setSelectedCard(activeCard)}
              className="text-gold-300 hover:text-gold-200 font-medium flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Story Card</span>
            </button>
          </div>
        </div>
      ) : (
        /* Warm inviting preview instead of cold locked box */
        <div className="rounded-2xl border border-gold-500/20 bg-gradient-to-r from-obsidian-850/90 to-rose-950/25 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] text-gold-300 font-medium">
              Preview · "{previewArchetype.archetype}"
            </span>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-md">
              {lang === "hi"
                ? "अपनी पहली चैट डिकोड करते ही इंस्टाग्राम-रेडी कपल वाइब कार्ड अनलॉक करें।"
                : lang === "hinglish"
                ? "Pehli chat decode karte hi apna Instagram-ready Couple Vibe Card unlock karo."
                : "Decode one chat to unlock your personalized, privacy-safe Couple Love DNA story card."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("sync")}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-obsidian-950 border border-gold-500/30 text-gold-200 text-xs font-semibold hover:bg-gold-500/10 transition-all"
          >
            <span>
              {lang === "hi" ? "स्टूडियो देखें" : lang === "hinglish" ? "Studio Dekho" : "Open Studio"}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Share Modal Dialog (Portal so card overflow-hidden / backdrop-blur never clips it) */}
      {selectedCard &&
        isMounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-obsidian-950/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedCard(null);
            }}
          >
            <div className="relative w-full max-w-[94vw] sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-obsidian-900 border border-gold-500/35 p-4 sm:p-6 shadow-2xl my-auto">
              <button
                onClick={() => setSelectedCard(null)}
                aria-label="Close share card"
                className="absolute top-3.5 right-3.5 text-zinc-400 hover:text-zinc-100 text-sm font-semibold p-2 rounded-xl hover:bg-white/10"
              >
                ✕
              </button>

              <div className="rounded-2xl bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-rose-950/50 border border-gold-400/40 p-4 sm:p-6 text-center space-y-4 shadow-luxury-card">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/25 text-gold-300 text-[11px] font-semibold uppercase tracking-widest">
                  <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
                  DUO Love DNA
                </div>

                <div>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-zinc-100">
                    {selectedCard.archetype}
                  </h3>
                  <p className="text-xs text-gold-300/90 mt-1 italic">"{selectedCard.quote}"</p>
                </div>

                <div className="bg-obsidian-900/90 rounded-xl p-3 border border-white/5 text-left text-xs space-y-2">
                  <div>
                    <span className="text-zinc-400 text-[10px] uppercase font-semibold block">
                      Relationship Dynamic
                    </span>
                    <p className="text-zinc-200">{selectedCard.tagline}</p>
                  </div>
                  <div>
                    <span className="text-zinc-400 text-[10px] uppercase font-semibold block">
                      Signature Superpower
                    </span>
                    <p className="text-zinc-200">{selectedCard.superpower}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-white/5">
                  <span>🔒 100% Private Analysis</span>
                  <span className="text-gold-400 font-semibold">{selectedCard.harmonyScore}% Harmony</span>
                </div>
              </div>

              <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                <button
                  onClick={handleCopyCard}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-gold-500 to-gold-400 text-obsidian-950 font-semibold text-xs hover:brightness-110 transition-all"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied Summary!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      <span>Copy Share Text</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setSelectedCard(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-medium transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
