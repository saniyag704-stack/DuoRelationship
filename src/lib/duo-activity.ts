import type { DuoDecodeResult } from "@/lib/couple-analysis";

export type LoggedActivity = {
  id: string;
  title: string;
  summary: string;
  timestamp: string;
};

export type DuoActivityState = {
  hasRealActivity: boolean;
  stats: {
    score: number | null;
    communicationClarity: number;
    deEscalatedMoments: number;
    currentStreakDays: number;
    totalDecodes: number;
    totalRewrites: number;
  };
  activities: LoggedActivity[];
  archetypeIndex: number;
  lastActiveDay: string | null;
};

export const DUO_ACTIVITY_STORAGE_KEY = "duo_real_activity_v1";
export const DUO_ACTIVITY_EVENT = "duo-activity-updated";

export const EMPTY_DUO_ACTIVITY: DuoActivityState = {
  hasRealActivity: false,
  stats: {
    score: null,
    communicationClarity: 0,
    deEscalatedMoments: 0,
    currentStreakDays: 0,
    totalDecodes: 0,
    totalRewrites: 0,
  },
  activities: [],
  archetypeIndex: 0,
  lastActiveDay: null,
};

function todayDayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function nextStreak(lastActiveDay: string | null, currentStreak: number): number {
  const today = todayDayKey();
  if (!lastActiveDay) return 1;
  if (lastActiveDay === today) return Math.max(1, currentStreak);

  const prevDate = new Date(`${lastActiveDay}T00:00:00`);
  const todayDate = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((todayDate.getTime() - prevDate.getTime()) / 86_400_000);
  if (diffDays === 1) return Math.max(1, currentStreak) + 1;
  return 1;
}

export function readDuoActivityState(): DuoActivityState {
  if (typeof window === "undefined") return EMPTY_DUO_ACTIVITY;
  try {
    const raw = window.localStorage.getItem(DUO_ACTIVITY_STORAGE_KEY);
    if (!raw) return EMPTY_DUO_ACTIVITY;
    const parsed = JSON.parse(raw) as Partial<DuoActivityState>;
    if (!parsed || typeof parsed !== "object" || !parsed.hasRealActivity) {
      return EMPTY_DUO_ACTIVITY;
    }
    return {
      hasRealActivity: true,
      stats: {
        score: typeof parsed.stats?.score === "number" ? parsed.stats.score : null,
        communicationClarity:
          typeof parsed.stats?.communicationClarity === "number"
            ? parsed.stats.communicationClarity
            : 0,
        deEscalatedMoments:
          typeof parsed.stats?.deEscalatedMoments === "number"
            ? parsed.stats.deEscalatedMoments
            : 0,
        currentStreakDays:
          typeof parsed.stats?.currentStreakDays === "number" ? parsed.stats.currentStreakDays : 0,
        totalDecodes:
          typeof parsed.stats?.totalDecodes === "number" ? parsed.stats.totalDecodes : 0,
        totalRewrites:
          typeof parsed.stats?.totalRewrites === "number" ? parsed.stats.totalRewrites : 0,
      },
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      archetypeIndex: typeof parsed.archetypeIndex === "number" ? parsed.archetypeIndex : 0,
      lastActiveDay: typeof parsed.lastActiveDay === "string" ? parsed.lastActiveDay : null,
    };
  } catch {
    return EMPTY_DUO_ACTIVITY;
  }
}

function writeDuoActivityState(next: DuoActivityState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DUO_ACTIVITY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(DUO_ACTIVITY_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function recordDecodeActivity(result: DuoDecodeResult): void {
  const prev = readDuoActivityState();
  const totalDecodes = prev.stats.totalDecodes + 1;
  const isConflict = result.detected_mood === "fight_tension";
  const deEscalatedMoments = prev.stats.deEscalatedMoments + (isConflict ? 1 : 0);

  const decodedAlignment = isConflict
    ? Math.round(result.visual_meter.right_pct * 0.65 + (100 - result.visual_meter.left_pct) * 0.35)
    : Math.round((result.visual_meter.left_pct + result.visual_meter.right_pct) / 2);

  const clampedSignal = Math.max(55, Math.min(98, decodedAlignment));
  const nextScore =
    prev.stats.score !== null
      ? Math.round((prev.stats.score * prev.stats.totalDecodes + clampedSignal) / totalDecodes)
      : clampedSignal;

  const claritySignal = Math.max(
    60,
    Math.min(98, Math.round(result.visual_meter.right_pct * 0.7 + 25)),
  );
  const nextClarity =
    prev.stats.communicationClarity > 0
      ? Math.round((prev.stats.communicationClarity + claritySignal) / 2)
      : claritySignal;

  const newEntry: LoggedActivity = {
    id: `decode-${Date.now()}`,
    title: isConflict ? "Tension Chat Decoded" : "Warm Moment Decoded",
    summary: result.visual_meter.headline,
    timestamp: new Date().toISOString(),
  };

  const next: DuoActivityState = {
    hasRealActivity: true,
    stats: {
      score: nextScore,
      communicationClarity: nextClarity,
      deEscalatedMoments,
      currentStreakDays: nextStreak(prev.lastActiveDay, prev.stats.currentStreakDays),
      totalDecodes,
      totalRewrites: prev.stats.totalRewrites,
    },
    activities: [newEntry, ...prev.activities].slice(0, 15),
    archetypeIndex: totalDecodes >= 3 ? 2 : isConflict ? 0 : 1,
    lastActiveDay: todayDayKey(),
  };

  writeDuoActivityState(next);
}

export function recordPracticeActivity(
  title: string,
  summary: string,
  kind: "rewrite" | "healed",
): void {
  const prev = readDuoActivityState();
  const totalRewrites = prev.stats.totalRewrites + (kind === "rewrite" ? 1 : 0);
  const deEscalatedMoments = prev.stats.deEscalatedMoments + (kind === "healed" ? 1 : 0);

  const baselineScore = prev.stats.score !== null ? Math.min(98, prev.stats.score + 2) : 76;
  const baselineClarity =
    prev.stats.communicationClarity > 0 ? Math.min(98, prev.stats.communicationClarity + 2) : 78;

  const newEntry: LoggedActivity = {
    id: `act-${Date.now()}`,
    title,
    summary,
    timestamp: new Date().toISOString(),
  };

  const next: DuoActivityState = {
    hasRealActivity: true,
    stats: {
      score: baselineScore,
      communicationClarity: baselineClarity,
      deEscalatedMoments,
      currentStreakDays: nextStreak(prev.lastActiveDay, prev.stats.currentStreakDays),
      totalDecodes: prev.stats.totalDecodes,
      totalRewrites,
    },
    activities: [newEntry, ...prev.activities].slice(0, 15),
    archetypeIndex: kind === "rewrite" ? 0 : 1,
    lastActiveDay: todayDayKey(),
  };

  writeDuoActivityState(next);
}
