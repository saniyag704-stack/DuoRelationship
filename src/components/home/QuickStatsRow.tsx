import { Flame, History, ScanEye, Send, ShieldCheck } from "lucide-react";

export type QuickStatsActivity = {
  id: string;
  title: string;
  summary: string;
  timestamp: string;
};

type QuickStatsTab = "decode" | "rewrite" | "home";

function formatActivityTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export function QuickStatsRow({
  hasRealActivity = false,
  stats = {
    totalDecodes: 0,
    totalRewrites: 0,
    deEscalatedMoments: 0,
    currentStreakDays: 0,
  },
  activities = [],
  onSelectTab,
}: {
  hasRealActivity?: boolean;
  stats?: {
    totalDecodes: number;
    totalRewrites: number;
    deEscalatedMoments: number;
    currentStreakDays: number;
  };
  activities?: QuickStatsActivity[];
  onSelectTab: (tab: QuickStatsTab) => void;
}) {
  if (!hasRealActivity) {
    return null;
  }

  const statItems = [
    {
      label: "Chats Decoded",
      value: stats.totalDecodes,
      icon: ScanEye,
      color: "text-gold-400",
      tab: "decode" as const,
    },
    {
      label: "Messages Softened",
      value: stats.totalRewrites,
      icon: Send,
      color: "text-rose-400",
      tab: "rewrite" as const,
    },
    {
      label: "Moments Healed",
      value: stats.deEscalatedMoments,
      icon: ShieldCheck,
      color: "text-emerald-400",
      tab: "decode" as const,
    },
    {
      label: "Mindful Streak",
      value: stats.currentStreakDays > 0 ? `${stats.currentStreakDays}d` : "1d",
      icon: Flame,
      color: "text-amber-400",
      tab: "home" as const,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onSelectTab(item.tab)}
              className="text-left group rounded-2xl bg-obsidian-900/80 border border-gold-500/15 p-3.5 hover:border-gold-500/35 transition-all duration-200 touch-manipulation"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                  {item.label}
                </span>
                <Icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <div className="font-display text-xl sm:text-2xl font-bold text-foreground">
                {item.value}
              </div>
            </button>
          );
        })}
      </div>

      {activities.length > 0 && (
        <div className="rounded-2xl bg-obsidian-900/60 border border-white/5 p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-gold-400" />
              Recent Moments
            </span>
            <span className="text-[11px] text-muted-foreground">{activities.length} logged</span>
          </div>

          <div className="space-y-2">
            {activities.slice(0, 3).map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-obsidian-850/60 border border-white/5 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-medium text-foreground/90 block">{act.title}</span>
                  <p className="text-muted-foreground text-[11px] mt-0.5 line-clamp-1">
                    {act.summary}
                  </p>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {formatActivityTime(act.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
