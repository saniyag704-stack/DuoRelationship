import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Check, Eye, Heart, Share2, ShieldCheck, Sparkles } from "lucide-react";
import type { HabitLang } from "@/components/daily-micro-habit-card";

export type CoupleVibeCard = {
  id: string;
  archetype: string;
  tagline: string;
  superpower: string;
  growthEdge: string;
  harmonyScore: number;
  quote: string;
};

export const COUPLE_VIBE_ARCHETYPES: CoupleVibeCard[] = [
  {
    id: "calm-anchor-passionate-storm",
    archetype: "The Calm Anchor & The Passionate Storm",
    tagline: "Grounding depth meets vibrant emotional courage",
    superpower: "De-escalating heated moments into grounded mutual empathy within 10 minutes",
    growthEdge:
      "Giving each other 15 minutes of quiet decompression before discussing complex logistics",
    harmonyScore: 92,
    quote: "One holds the center, while the other breathes fire and wonder into life.",
  },
  {
    id: "silent-guardian-radiant-sun",
    archetype: "The Silent Guardian & The Radiant Sun",
    tagline: "Quiet loyalty meets infectious emotional warmth",
    superpower: "Turning high-pressure weeks into a sanctuary of understated teamwork",
    growthEdge: "Articulating unspoken expectations before they turn into silent fatigue",
    harmonyScore: 89,
    quote: "Where quiet devotion meets boundless emotional sunshine.",
  },
  {
    id: "twin-strategists-soulmates",
    archetype: "The Dual Visionaries",
    tagline: "Intellectual banter rooted in deep emotional security",
    superpower:
      "Solving relationship bottlenecks with radical transparency and deep mutual respect",
    growthEdge:
      "Remembering to transition from intellectual problem-solving into gentle bodily affection",
    harmonyScore: 95,
    quote: "A partnership of sharp minds and unconditionally tender hearts.",
  },
];

export function WeeklyVibeReport({
  lang,
  hasRealActivity = false,
  unlockedVibeCards = [],
  onOpenStudio,
}: {
  lang: HabitLang;
  hasRealActivity?: boolean;
  unlockedVibeCards?: CoupleVibeCard[];
  onOpenStudio: () => void;
}) {
  const [selectedCard, setSelectedCard] = useState<CoupleVibeCard | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const activeCard: CoupleVibeCard | null =
    unlockedVibeCards.length > 0
      ? unlockedVibeCards[0]
      : hasRealActivity
        ? COUPLE_VIBE_ARCHETYPES[0]
        : null;

  const previewArchetype = COUPLE_VIBE_ARCHETYPES[0];

  const handleCopyCard = () => {
    if (!selectedCard) return;
    const textToCopy = `✨ DUO Love DNA Archetype: ${selectedCard.archetype}
"${selectedCard.quote}"
Relationship Superpower: ${selectedCard.superpower}
Harmony Score: ${selectedCard.harmonyScore}%
Calibrated via DUO Emotional Co-Pilot (100% Private)`;

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(textToCopy);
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
          <h4 className="font-display text-lg sm:text-xl text-foreground font-medium mt-0.5">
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
            type="button"
            onClick={() => setSelectedCard(activeCard)}
            className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-500/15 border border-gold-500/30 text-gold-300 text-xs font-medium hover:bg-gold-500/25 transition-all"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Card</span>
          </button>
        )}
      </div>

      {activeCard ? (
        <div className="relative rounded-2xl overflow-hidden border border-gold-500/25 bg-gradient-to-br from-obsidian-850 via-obsidian-900 to-rose-900/35 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-foreground/85 italic">"{activeCard.tagline}"</p>
            <span className="px-2.5 py-1 rounded-full bg-gold-500/15 border border-gold-400/30 text-gold-300 text-xs font-semibold">
              {activeCard.harmonyScore}% Harmony
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="bg-obsidian-950/60 rounded-xl p-3 border border-white/5">
              <span className="text-gold-400 font-medium block mb-0.5">⚡ Superpower</span>
              <p className="text-foreground/80 leading-relaxed">{activeCard.superpower}</p>
            </div>
            <div className="bg-obsidian-950/60 rounded-xl p-3 border border-white/5">
              <span className="text-rose-300 font-medium block mb-0.5">🌱 Growth Edge</span>
              <p className="text-foreground/80 leading-relaxed">{activeCard.growthEdge}</p>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              Zero private chats exposed
            </span>
            <button
              type="button"
              onClick={() => setSelectedCard(activeCard)}
              className="text-gold-300 hover:text-gold-200 font-medium flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Story Card</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-gold-500/20 bg-gradient-to-r from-obsidian-850/90 to-rose-900/25 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] text-gold-300 font-medium">
              Preview · "{previewArchetype.archetype}"
            </span>
            <p className="text-xs text-foreground/80 leading-relaxed max-w-md">
              {lang === "hi"
                ? "अपनी पहली चैट डिकोड करते ही इंस्टाग्राम-रेडी कपल वाइब कार्ड अनलॉक करें।"
                : lang === "hinglish"
                  ? "Pehli chat decode karte hi apna Instagram-ready Couple Vibe Card unlock karo."
                  : "Decode one chat to unlock your personalized, privacy-safe Couple Love DNA story card."}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenStudio}
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-obsidian-950 border border-gold-500/30 text-gold-200 text-xs font-semibold hover:bg-gold-500/10 transition-all"
          >
            <span>
              {lang === "hi"
                ? "स्टूडियो देखें"
                : lang === "hinglish"
                  ? "Studio Dekho"
                  : "Open Studio"}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedCard &&
        isMounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-obsidian-950/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedCard(null);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="relative w-full max-w-[94vw] sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-obsidian-900 border border-gold-500/35 p-4 sm:p-6 shadow-2xl my-auto"
            >
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                aria-label="Close share card"
                className="absolute top-3.5 right-3.5 text-muted-foreground hover:text-foreground text-sm font-semibold p-2 rounded-xl hover:bg-white/10"
              >
                ✕
              </button>

              <div className="rounded-2xl bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-rose-900/50 border border-gold-400/40 p-4 sm:p-6 text-center space-y-4 shadow-luxury-card">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/25 text-gold-300 text-[11px] font-semibold uppercase tracking-widest">
                  <Heart className="w-3 h-3 text-rose-400 fill-rose-400" />
                  DUO Love DNA
                </div>

                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                    {selectedCard.archetype}
                  </h3>
                  <p className="text-xs text-gold-300/90 mt-1 italic">"{selectedCard.quote}"</p>
                </div>

                <div className="bg-obsidian-900/90 rounded-xl p-3 border border-white/5 text-left text-xs space-y-2">
                  <div>
                    <span className="text-muted-foreground text-[10px] uppercase font-semibold block">
                      Relationship Dynamic
                    </span>
                    <p className="text-foreground/90">{selectedCard.tagline}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[10px] uppercase font-semibold block">
                      Signature Superpower
                    </span>
                    <p className="text-foreground/90">{selectedCard.superpower}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-white/5">
                  <span>🔒 100% Private Analysis</span>
                  <span className="text-gold-400 font-semibold">
                    {selectedCard.harmonyScore}% Harmony
                  </span>
                </div>
              </div>

              <div className="mt-4 sm:mt-5 flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                <button
                  type="button"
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
                  type="button"
                  onClick={() => setSelectedCard(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-foreground/85 text-xs font-medium transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
