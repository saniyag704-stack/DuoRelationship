"use client";

import React from "react";
import { useRelationship } from "@/context/RelationshipContext";
import { ScanEye, Send, ShieldCheck, Flame, History } from "lucide-react";
import { formatDate } from "@/lib/utils";

export function QuickStatsRow() {
  const { state, hasRealActivity, setActiveTab } = useRelationship();
  const { totalDecodes, totalRewrites, deEscalatedMoments, currentStreakDays } = state.stats;

  // Hide empty 0-stat dashboard clutter for brand-new users so the homepage stays calm and warm
  if (!hasRealActivity) {
    return null;
  }

  const statItems = [
    {
      label: "Chats Decoded",
      value: totalDecodes,
      icon: ScanEye,
      color: "text-gold-400",
      tab: "decode" as const,
    },
    {
      label: "Messages Softened",
      value: totalRewrites,
      icon: Send,
      color: "text-rose-400",
      tab: "rewrite" as const,
    },
    {
      label: "Moments Healed",
      value: deEscalatedMoments,
      icon: ShieldCheck,
      color: "text-emerald-400",
      tab: "decode" as const,
    },
    {
      label: "Mindful Streak",
      value: currentStreakDays > 0 ? `${currentStreakDays}d` : "1d",
      icon: Flame,
      color: "text-amber-400",
      tab: "home" as const,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className="text-left group rounded-2xl bg-obsidian-900/80 border border-gold-500/15 p-3.5 hover:border-gold-500/35 transition-all duration-200"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium text-zinc-400 group-hover:text-zinc-200 transition-colors">
                  {item.label}
                </span>
                <Icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <div className="font-serif text-xl sm:text-2xl font-bold text-zinc-100">
                {item.value}
              </div>
            </button>
          );
        })}
      </div>

      {state.activities.length > 0 && (
        <div className="rounded-2xl bg-obsidian-900/60 border border-white/5 p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-gold-400" />
              Recent Moments
            </span>
            <span className="text-[11px] text-zinc-400">{state.activities.length} logged</span>
          </div>

          <div className="space-y-2">
            {state.activities.slice(0, 3).map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-obsidian-850/60 border border-white/5 text-xs"
              >
                <div>
                  <span className="font-medium text-zinc-200 block">{act.title}</span>
                  <p className="text-zinc-400 text-[11px] mt-0.5 line-clamp-1">{act.summary}</p>
                </div>
                <span className="text-[10px] text-zinc-400 shrink-0">
                  {formatDate(act.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
