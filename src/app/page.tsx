"use client";

import React from "react";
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

export default function HomeDashboard() {
  const { activeTab, state, isHydrated } = useRelationship();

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

  const greeting =
    state.language === "hi"
      ? `नमस्ते${state.userName ? `, ${state.userName}` : ""} 🤍`
      : state.language === "hinglish"
      ? `Hey${state.userName ? ` ${state.userName}` : ""} 🤍`
      : `Welcome back${state.userName ? `, ${state.userName}` : ""} 🤍`;

  // Clean, Couple-First Home Dashboard
  return (
    <div className="space-y-6 pb-24">
      {/* Compact Greeting + Single Trust Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm sm:text-base font-medium text-zinc-200">{greeting}</p>
        <SecurityBadge variant="compact" />
      </div>

      {/* Hero + 4 Instant Couple Situation Cards */}
      <PrimaryDecodeAction />

      {/* Daily 1-Minute Couple Connection Ritual */}
      <DailyMicroHabitCard />

      {/* Warm Emotional Alignment Meter */}
      <EmotionalAlignmentMeter />

      {/* Shareable Couple Vibe Preview */}
      <WeeklyVibeReport />

      {/* Real Activity Stats (appears cleanly once user has activity) */}
      <QuickStatsRow />
    </div>
  );
}
