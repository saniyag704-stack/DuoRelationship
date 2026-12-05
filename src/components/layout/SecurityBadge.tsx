"use client";

import React from "react";
import { Lock } from "lucide-react";

interface SecurityBadgeProps {
  className?: string;
  variant?: "full" | "compact";
}

export function SecurityBadge({ className = "", variant = "compact" }: SecurityBadgeProps) {
  if (variant === "compact") {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-obsidian-900/80 border border-gold-500/20 text-[11px] text-gold-300 font-medium tracking-wide backdrop-blur-md ${className}`}
      >
        <Lock className="w-3 h-3 text-gold-400 shrink-0" />
        <span>100% Private & Encrypted · Zero Chat Storage</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-obsidian-900/85 border border-gold-500/25 text-[11px] sm:text-xs text-zinc-200 font-medium shadow-sm backdrop-blur-md ${className}`}
    >
      <Lock className="w-3.5 h-3.5 text-gold-400 shrink-0" />
      <span>
        <span className="text-gold-300 font-semibold">100% Private & Encrypted</span> · Chats never stored
      </span>
    </div>
  );
}
