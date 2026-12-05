"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Heart, MessageCircle, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";
import confetti from "canvas-confetti";
import { DAILY_HABITS_POOL } from "@/lib/constants";

function SharedRitualContent() {
  const params = useSearchParams();
  const fallback = DAILY_HABITS_POOL[0];

  const title = params.get("t") || fallback.title;
  const prompt = params.get("m") || fallback.actionPrompt;
  const category = params.get("c") || fallback.category;
  const duration = params.get("d") || String(fallback.estimatedMinutes);
  const fromName = params.get("from") || "";
  const toName = params.get("to") || "";

  const [accepted, setAccepted] = useState(false);

  const handleAccept = () => {
    setAccepted(true);
    try {
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#D4AF37", "#E47A94", "#4EBA88", "#F9EEC6"],
      });
    } catch {
      // ignore if confetti unavailable
    }
  };

  const handleReplyOnWhatsApp = () => {
    const senderPrefix = fromName ? `Hey ${fromName} ` : "";
    const msg = `${senderPrefix}🤍 I saw your DUO Couple Ritual ("${title}") — I'm in! Let's do this together today 🫂✨`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6 px-1 sm:px-4">
      <div className="w-full max-w-lg rounded-3xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-rose-950/40 border border-gold-500/35 p-5 sm:p-8 shadow-2xl space-y-5 relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-gold-500/12 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-rose-500/12 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[11px] font-semibold uppercase tracking-wider">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
            <span>
              {toName || fromName
                ? `${toName ? `For ${toName}` : "For You"}${fromName ? ` · From ${fromName}` : ""}`
                : "Shared Couple Ritual"}
            </span>
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-100 leading-tight">
            {title}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-gold-300 capitalize">
              {category}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-gold-400" />
              {duration} min connection
            </span>
          </div>
        </div>

        {/* Exact Shared Ritual Prompt Box */}
        <div className="relative z-10 rounded-2xl bg-obsidian-950/85 border border-gold-500/25 p-5 sm:p-6 space-y-3">
          <span className="text-[10px] uppercase tracking-widest text-gold-400 font-semibold block">
            Today's Love Invitation
          </span>
          <p className="font-serif text-lg sm:text-xl text-gold-100 leading-relaxed">
            "{prompt}"
          </p>
        </div>

        {/* Interactive Partner Response */}
        <div className="relative z-10 space-y-3">
          {!accepted ? (
            <button
              type="button"
              onClick={handleAccept}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-rose-500 via-gold-500 to-gold-400 text-obsidian-950 font-bold text-sm sm:text-base shadow-gold-glow hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <Heart className="w-4 h-4 fill-obsidian-950" />
              <span>Yes, Let's Do This Together 🫂</span>
            </button>
          ) : (
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/35 p-4 text-center space-y-3">
              <div className="inline-flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Accepted with love ✨</span>
              </div>
              <button
                type="button"
                onClick={handleReplyOnWhatsApp}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30 text-xs font-semibold transition-all inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send "I'm In 🤍" Reply on WhatsApp</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer: Privacy + Optional link to full DUO app */}
        <div className="relative z-10 pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>100% Private DUO Moment</span>
          </span>

          <Link
            href="/"
            className="inline-flex items-center gap-1 text-gold-300 hover:text-gold-200 font-medium"
          >
            <Sparkles className="w-3 h-3" />
            <span>Open Full DUO App</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SharedRitualPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-gold-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <SharedRitualContent />
    </Suspense>
  );
}
