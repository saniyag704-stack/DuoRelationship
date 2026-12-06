import { useState } from "react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Heart,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { HabitLang } from "@/components/daily-micro-habit-card";

export type SharedRitualData = {
  title: string;
  prompt: string;
  category: string;
  duration: string;
  fromName: string;
  toName: string;
  lang: HabitLang;
};

const FALLBACK_RITUAL: Record<
  HabitLang,
  { title: string; prompt: string; category: string; duration: string }
> = {
  en: {
    title: "The 10-Second Voice Tone Shift",
    prompt:
      "Send a 10-second voice note instead of a text today. Let them hear the warmth in your voice rather than guessing your inflection.",
    category: "Attunement",
    duration: "1",
  },
  hinglish: {
    title: "10-Second Pyaari Voice Note",
    prompt:
      "Aaj normal text ki jagah 10-second ka ek warm voice note bhejo — taaki aapke shabdon ke saath aapki awaaz ka pyaar bhi pahunche.",
    category: "Attunement",
    duration: "1",
  },
  hi: {
    title: "10-सेकंड का प्यार भरा वॉइस नोट",
    prompt:
      "आज सिर्फ़ टेक्स्ट मैसेज की जगह 10 सेकंड का एक प्यारा वॉइस नोट भेजें — ताकि शब्दों के साथ आपकी आवाज़ की गर्माहट भी महसूस हो।",
    category: "जुड़ाव",
    duration: "1",
  },
};

export function hasSharedRitualParams(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.has("t") || params.has("m");
}

export function decodeRitualFromSearch(
  search: string,
  defaultLang: HabitLang = "hinglish",
): SharedRitualData {
  const params = new URLSearchParams(search);
  const rawLang = params.get("lang");
  const lang: HabitLang =
    rawLang === "hi"
      ? "hi"
      : rawLang === "hinglish"
        ? "hinglish"
        : rawLang === "en"
          ? "en"
          : defaultLang;
  const fallback = FALLBACK_RITUAL[lang];

  return {
    title: params.get("t") || fallback.title,
    prompt: params.get("m") || fallback.prompt,
    category: params.get("c") || fallback.category,
    duration: params.get("d") || fallback.duration,
    fromName: params.get("from") || "",
    toName: params.get("to") || "",
    lang,
  };
}

export function SharedRitualView({
  lang,
  ritual,
  fullScreen = false,
  onOpenFullApp,
  onAcceptRitual,
}: {
  lang: HabitLang;
  ritual?: Partial<SharedRitualData>;
  fullScreen?: boolean;
  onOpenFullApp?: () => void;
  onAcceptRitual?: (title: string) => void;
}) {
  const activeLang = ritual?.lang ?? lang;
  const fallback = FALLBACK_RITUAL[activeLang];

  const title = ritual?.title || fallback.title;
  const prompt = ritual?.prompt || fallback.prompt;
  const category = ritual?.category || fallback.category;
  const duration = ritual?.duration || fallback.duration;
  const fromName = ritual?.fromName || "";
  const toName = ritual?.toName || "";

  const [accepted, setAccepted] = useState(false);

  const ui =
    activeLang === "hi"
      ? {
          sharedDefault: "प्यार भरा कपल रिचुअल",
          forLabel: "के लिए",
          fromLabel: "की तरफ़ से",
          minConnection: "मिनट का जुड़ाव",
          inviteTitle: "आज का प्यार भरा निमंत्रण",
          acceptBtn: "हाँ, चलो साथ करते हैं 🫂",
          acceptedMsg: "दिल से स्वीकार किया ✨",
          replyWaBtn: 'WhatsApp पर "हाँ, ज़रूर 🤍" भेजें',
          replyWaMsg: `${fromName ? `${fromName} ` : ""}🤍 मैंने आपका DUO कपल रिचुअल ("${title}") देखा — चलो आज यह पल साथ जीते हैं 🫂✨`,
          privacy: "100% प्राइवेट DUO पल",
          openApp: "पूरा DUO ऐप खोलें",
        }
      : activeLang === "hinglish"
        ? {
            sharedDefault: "Shared Couple Ritual",
            forLabel: "For",
            fromLabel: "From",
            minConnection: "min connection",
            inviteTitle: "Aaj Ka Pyaara Couple Invite",
            acceptBtn: "Haan, Chalo Saath Karte Hain 🫂",
            acceptedMsg: "Dil se accept kiya ✨",
            replyWaBtn: 'WhatsApp par "I\'m In 🤍" Reply Bhejo',
            replyWaMsg: `${fromName ? `Hey ${fromName} ` : ""}🤍 Maine tumhara DUO Couple Ritual ("${title}") dekha — chalo aaj saath karte hain 🫂✨`,
            privacy: "100% Private DUO Moment",
            openApp: "Open Full DUO App",
          }
        : {
            sharedDefault: "Shared Couple Ritual",
            forLabel: "For",
            fromLabel: "From",
            minConnection: "min connection",
            inviteTitle: "Today's Love Invitation",
            acceptBtn: "Yes, Let's Do This Together 🫂",
            acceptedMsg: "Accepted with love ✨",
            replyWaBtn: 'Send "I\'m In 🤍" Reply on WhatsApp',
            replyWaMsg: `${fromName ? `Hey ${fromName} ` : ""}🤍 I saw your DUO Couple Ritual ("${title}") — I'm in! Let's do this together today 🫂✨`,
            privacy: "100% Private DUO Moment",
            openApp: "Open Full DUO App",
          };

  const handleAccept = () => {
    setAccepted(true);
    onAcceptRitual?.(title);
    try {
      confetti({
        particleCount: 65,
        spread: 75,
        origin: { y: 0.6 },
        colors: ["#D4AF37", "#E47A94", "#4EBA88", "#F9EEC6"],
      });
    } catch {
      // Safe fallback in headless browser
    }
  };

  const handleReplyOnWhatsApp = () => {
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(ui.replyWaMsg)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const badgeText =
    toName || fromName
      ? activeLang === "hi"
        ? `${toName ? `${toName} ${ui.forLabel}` : "आपके लिए"}${fromName ? ` · ${fromName} ${ui.fromLabel}` : ""}`
        : `${toName ? `${ui.forLabel} ${toName}` : "For You"}${fromName ? ` · ${ui.fromLabel} ${fromName}` : ""}`
      : ui.sharedDefault;

  const card = (
    <div
      className={`w-full ${fullScreen ? "max-w-lg" : ""} rounded-3xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-rose-900/40 border border-gold-500/35 p-5 sm:p-7 shadow-luxury-card space-y-5 relative overflow-hidden`}
    >
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-gold-500/12 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-rose-500/12 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[11px] font-semibold uppercase tracking-wider">
          <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
          <span>{badgeText}</span>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground leading-tight">
          {title}
        </h2>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-gold-300 capitalize">
            {category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-gold-400" />
            {duration} {ui.minConnection}
          </span>
        </div>
      </div>

      <div className="relative z-10 rounded-2xl bg-obsidian-950/85 border border-gold-500/25 p-5 sm:p-6 space-y-3">
        <span className="text-[10px] uppercase tracking-widest text-gold-400 font-semibold block">
          {ui.inviteTitle}
        </span>
        <p className="font-display text-lg sm:text-xl text-gold-100 leading-relaxed">"{prompt}"</p>
      </div>

      <div className="relative z-10 space-y-3">
        {!accepted ? (
          <button
            type="button"
            onClick={handleAccept}
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-rose-400 via-gold-400 to-gold-300 text-obsidian-950 font-bold text-sm sm:text-base gold-glow hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 touch-manipulation"
          >
            <Heart className="w-4 h-4 fill-obsidian-950" />
            <span>{ui.acceptBtn}</span>
          </button>
        ) : (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/35 p-4 text-center space-y-3">
            <div className="inline-flex items-center gap-2 text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              <span>{ui.acceptedMsg}</span>
            </div>
            <button
              type="button"
              onClick={handleReplyOnWhatsApp}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30 text-xs font-semibold transition-all inline-flex items-center justify-center gap-2 touch-manipulation"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{ui.replyWaBtn}</span>
            </button>
          </div>
        )}
      </div>

      <div className="relative z-10 pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>{ui.privacy}</span>
        </span>

        {onOpenFullApp && (
          <button
            type="button"
            onClick={onOpenFullApp}
            className="inline-flex items-center gap-1 text-gold-300 hover:text-gold-200 font-medium touch-manipulation"
          >
            <Sparkles className="w-3 h-3" />
            <span>{ui.openApp}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center py-6 px-1 sm:px-4">{card}</div>
    );
  }

  return card;
}
