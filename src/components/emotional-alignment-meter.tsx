import { ArrowRight, HeartHandshake, Sparkles } from "lucide-react";
import type { HabitLang } from "@/components/daily-micro-habit-card";

type AlignmentStats = {
  score: number | null;
  communicationClarity: number;
  deEscalatedMoments: number;
  currentStreakDays: number;
  totalDecodes: number;
  totalRewrites: number;
};

export function EmotionalAlignmentMeter({
  lang,
  hasRealActivity = false,
  stats = {
    score: null,
    communicationClarity: 0,
    deEscalatedMoments: 0,
    currentStreakDays: 0,
    totalDecodes: 0,
    totalRewrites: 0,
  },
  onStartCheck,
}: {
  lang: HabitLang;
  hasRealActivity?: boolean;
  stats?: AlignmentStats;
  onStartCheck: () => void;
}) {
  const { score, communicationClarity, deEscalatedMoments, currentStreakDays } = stats;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    score !== null ? circumference - (score / 100) * circumference : circumference * 0.25;

  const getVibeStatus = (scoreVal: number) => {
    if (scoreVal >= 88) {
      return lang === "hi"
        ? "गहरा जुड़ाव और समझ 💛"
        : lang === "hinglish"
          ? "Gehra Pyaar & Attunement 💛"
          : "Deep Resonance & High Attunement 💛";
    }
    if (scoreVal >= 75) {
      return lang === "hi"
        ? "शांत और प्यार भरी बातचीत 🤍"
        : lang === "hinglish"
          ? "Shant aur Pyaar Bhara Bond 🤍"
          : "Grounded & Mindfully Connected 🤍";
    }
    if (scoreVal >= 60) {
      return lang === "hi"
        ? "रिश्ता और बेहतर हो रहा है 🌱"
        : lang === "hinglish"
          ? "Active Repair & Warmth 🌱"
          : "Active Repair & Growth 🌱";
    }
    return lang === "hi"
      ? "भावनाओं की समझ बन रही है ✨"
      : lang === "hinglish"
        ? "Dil Se Samajh Shuru Hui ✨"
        : "Building Shared Clarity ✨";
  };

  const titleText = lang === "hi" ? "इमोशनल अलाइनमेंट मीटर" : "Emotional Alignment Meter";

  const emptyHeadline =
    lang === "hi"
      ? "आपका कपल बॉन्ड पल्स तैयार है ✨"
      : lang === "hinglish"
        ? "Aapka Couple Bond Pulse Taiyaar Hai ✨"
        : "Your Couple Bond Pulse Is Ready ✨";

  const emptySub =
    lang === "hi"
      ? "पहली चैट समझते ही या सिम्युलेटर में अभ्यास करते ही आपका लाइव स्कोर दिखेगा।"
      : lang === "hinglish"
        ? "Pehli chat decode karne ya Simulator practice se aapka live alignment score dikhega."
        : "Your real-time alignment grows naturally as you decode chats or rehearse talks.";

  const activeSub =
    lang === "hi"
      ? `${stats.totalDecodes} चैट डिकोड · ${stats.totalRewrites} पल प्यार से संभाले गए।`
      : lang === "hinglish"
        ? `${stats.totalDecodes} chats decoded · ${stats.totalRewrites} moments softened together.`
        : `${stats.totalDecodes} chats decoded · ${stats.totalRewrites} moments softened together.`;

  const ctaLabel =
    lang === "hi"
      ? "10 सेकंड में शुरू करें"
      : lang === "hinglish"
        ? "Abhi Shuru Karein"
        : "Start 10-Sec Check";

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-obsidian-900/95 via-obsidian-850 to-obsidian-900/90 border border-gold-500/20 p-4 sm:p-6 shadow-luxury-card backdrop-blur-md">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 140 140">
              <defs>
                <linearGradient id="goldRoseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#D4AF37" />
                  <stop offset="55%" stopColor="#E47A94" />
                  <stop offset="100%" stopColor="#4EBA88" />
                </linearGradient>
              </defs>

              <circle
                cx="70"
                cy="70"
                r={radius}
                className="stroke-obsidian-700/60"
                strokeWidth="9"
                fill="transparent"
              />

              {hasRealActivity && score !== null ? (
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="url(#goldRoseGradient)"
                  strokeWidth="9"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-1000 ease-out"
                />
              ) : (
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  stroke="url(#goldRoseGradient)"
                  strokeOpacity="0.4"
                  strokeWidth="7"
                  strokeDasharray="6 8"
                  fill="transparent"
                  className="animate-pulse"
                />
              )}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
              {hasRealActivity && score !== null ? (
                <>
                  <span className="font-display text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-gold-300 via-rose-200 to-gold-400">
                    {score}%
                  </span>
                  <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider mt-0.5">
                    Alignment
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center">
                  <Sparkles className="w-5 h-5 text-gold-400 mb-1" />
                  <span className="text-[10px] uppercase font-semibold text-gold-300 tracking-wider">
                    Alignment
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1.5 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-400 flex items-center gap-1.5">
                <HeartHandshake className="w-3.5 h-3.5 text-rose-400" />
                {titleText}
              </span>
            </div>

            {hasRealActivity && score !== null ? (
              <>
                <h3 className="font-display text-lg sm:text-xl text-foreground font-medium">
                  {getVibeStatus(score)}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
                  {activeSub}
                </p>
              </>
            ) : (
              <>
                <h3 className="font-display text-lg text-foreground font-medium">
                  {emptyHeadline}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">{emptySub}</p>
              </>
            )}
          </div>
        </div>

        {hasRealActivity && score !== null ? (
          <div className="w-full md:w-auto grid grid-cols-3 md:flex md:flex-col gap-3 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-white/5 md:pl-6 shrink-0">
            <div className="text-center md:text-left">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">
                Clarity
              </span>
              <span className="text-base font-display font-semibold text-foreground">
                {communicationClarity}%
              </span>
            </div>
            <div className="text-center md:text-left">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">
                Healed
              </span>
              <span className="text-base font-display font-semibold text-gold-300">
                {deEscalatedMoments}
              </span>
            </div>
            <div className="text-center md:text-left">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider block">
                Streak
              </span>
              <span className="text-base font-display font-semibold text-rose-300">
                {currentStreakDays > 0 ? `${currentStreakDays}d` : "1d"}
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onStartCheck}
            className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500/15 border border-gold-500/35 text-gold-200 text-xs font-semibold hover:bg-gold-500/25 transition-all"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
