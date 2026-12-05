"use client";

import React, { useState } from "react";
import { useRelationship } from "@/context/RelationshipContext";
import { EmotionalAlignmentMeter } from "@/components/home/EmotionalAlignmentMeter";
import { PrimaryDecodeAction } from "@/components/home/PrimaryDecodeAction";
import { DailyMicroHabitCard } from "@/components/home/DailyMicroHabitCard";
import { WeeklyVibeReport } from "@/components/home/WeeklyVibeReport";
import { QuickStatsRow } from "@/components/home/QuickStatsRow";
import { DecodePreview } from "@/components/decode/DecodePreview";
import { SoftenerPreview } from "@/components/rewrite/SoftenerPreview";
import { SyncPreview } from "@/components/sync/SyncPreview";
import { SecurityBadge } from "@/components/layout/SecurityBadge";
import { Heart, Pencil, Check, X } from "lucide-react";

export default function HomeDashboard() {
  const { activeTab, state, isHydrated, setCoupleNames } = useRelationship();
  const [editingNames, setEditingNames] = useState(false);
  const [myNameDraft, setMyNameDraft] = useState("");
  const [partnerNameDraft, setPartnerNameDraft] = useState("");

  if (!isHydrated) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 rounded-full border-2 border-gold-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  // Route to the corresponding mature tab
  if (activeTab === "decode") {
    return <DecodePreview />;
  }

  if (activeTab === "rewrite") {
    return <SoftenerPreview />;
  }

  if (activeTab === "sync") {
    return <SyncPreview />;
  }

  const hasNames = Boolean(
    (state.userName && state.userName !== "You") ||
      (state.partnerName && state.partnerName !== "Partner")
  );
  const coupleDisplay =
    state.userName && state.partnerName
      ? `${state.userName} & ${state.partnerName}`
      : state.userName || state.partnerName || "";

  const greeting =
    state.language === "hi"
      ? hasNames
        ? `${coupleDisplay} का सुरक्षित स्पेस 🤍`
        : "आपका सुरक्षित कपल स्पेस 🤍"
      : state.language === "hinglish"
      ? hasNames
        ? `${coupleDisplay} · Dil Se Space 🤍`
        : "Aapka Private Couple Space 🤍"
      : hasNames
      ? `${coupleDisplay}'s Private Sanctuary 🤍`
      : "Your Private Couple Sanctuary 🤍";

  const addNamesLabel =
    state.language === "hi"
      ? "नाम जोड़ें"
      : state.language === "hinglish"
      ? "Apna & Partner Naam Likho"
      : "Personalize Couple Names";

  const openEditor = () => {
    setMyNameDraft(state.userName && state.userName !== "You" ? state.userName : "");
    setPartnerNameDraft(state.partnerName && state.partnerName !== "Partner" ? state.partnerName : "");
    setEditingNames(true);
  };

  const saveNames = () => {
    setCoupleNames(myNameDraft, partnerNameDraft);
    setEditingNames(false);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Top Couple Sanctuary Bar + Trust Pill */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-medium text-zinc-100">
              <Heart className="w-4 h-4 text-rose-400 fill-rose-400/40" />
              <span>{greeting}</span>
            </span>

            {!editingNames && (
              <button
                type="button"
                onClick={openEditor}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-obsidian-900/90 border border-gold-500/20 hover:border-gold-400/45 text-[11px] text-gold-300 transition-all"
              >
                <Pencil className="w-3 h-3" />
                <span>{hasNames ? "Edit" : addNamesLabel}</span>
              </button>
            )}
          </div>

          <SecurityBadge variant="compact" />
        </div>

        {/* Inline Couple Name Personalizer (Ownership & Warmth Psychology) */}
        {editingNames && (
          <div className="rounded-2xl bg-obsidian-900/95 border border-gold-500/30 p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shadow-luxury-card">
            <input
              value={myNameDraft}
              onChange={(e) => setMyNameDraft(e.target.value)}
              placeholder="Your name (e.g. Aarav)"
              className="flex-1 rounded-xl bg-obsidian-950 border border-white/10 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-gold-400/50"
            />
            <span className="text-center text-rose-400 text-xs font-bold">&amp;</span>
            <input
              value={partnerNameDraft}
              onChange={(e) => setPartnerNameDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveNames()}
              placeholder="Partner's name (e.g. Ananya)"
              className="flex-1 rounded-xl bg-obsidian-950 border border-white/10 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-gold-400/50"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={saveNames}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-gradient-to-r from-gold-500 to-rose-400 text-obsidian-950 font-bold text-xs"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingNames(false)}
                className="p-2 rounded-xl bg-obsidian-950 border border-white/10 text-zinc-400 hover:text-zinc-200"
                aria-label="Cancel editing names"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hero + Daily Heart Check-In + Live Magic Preview + 4 Couple Superpowers */}
      <PrimaryDecodeAction />

      {/* Daily Shared Couple Ritual (Retention Hook + WhatsApp Partner Share) */}
      <DailyMicroHabitCard />

      {/* Warm Couple Bond Pulse */}
      <EmotionalAlignmentMeter />

      {/* Shareable Couple Vibe Archetype */}
      <WeeklyVibeReport />

      {/* Active Couple Stats & Recent Moments */}
      <QuickStatsRow />
    </div>
  );
}
