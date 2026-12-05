"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRelationship } from "@/context/RelationshipContext";
import { getLocalizedHabit } from "@/lib/constants";
import {
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  RefreshCw,
  BrainCircuit,
  Heart,
  Share2,
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  MessageCircle,
  Instagram,
  Send,
  Globe,
} from "lucide-react";
import confetti from "canvas-confetti";

export function DailyMicroHabitCard() {
  const { state, toggleDailyHabit, rotateDailyHabit } = useRelationship();
  const habit = state.dailyHabit;
  const lang = state.language;
  const localized = getLocalizedHabit(habit, lang);

  const [showWhy, setShowWhy] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const copy =
    lang === "hi"
      ? {
          badge: "दैनिक कपल रिचुअल · Relationship Vitamin",
          today: "(आज)",
          shareBtn: "शेयर करें",
          minLabel: "मिनट का पल",
          done: "आज पूरा हुआ ✨",
          whyShow: "यह क्यों काम करता है?",
          whyHide: "छुपाएँ",
          shareMoreHint: "WhatsApp · Instagram · और भी",
          modalHeading: "आज का कपल रिचुअल शेयर करें",
          shareOn: "सीधे शेयर करें",
          moreApps: "अन्य ऐप्स",
          downloadPng: "स्टोरी कार्ड डाउनलोड करें (PNG)",
          copyText: "टेक्स्ट कॉपी करें",
          copied: "कॉपी हो गया!",
          copiedNotice: "रिचुअल मैसेज कॉपी हो गया! ✨",
          instaNotice: "मैसेज कॉपी हो गया! Instagram खुल रहा है — Story या DM में पेस्ट करें ✨",
          pngNotice: "स्टोरी इमेज डाउनलोड हो गई! Instagram Story या WhatsApp Status पर लगाएँ ✨",
        }
      : lang === "hinglish"
      ? {
          badge: "Daily Micro-Habit · Relationship Vitamin",
          today: "(Today)",
          shareBtn: "Share Ritual",
          minLabel: "min ritual",
          done: "Aaj complete hua ✨",
          whyShow: "Yeh kyun kaam karta hai?",
          whyHide: "Hide Psychology",
          shareMoreHint: "WhatsApp · Instagram · More",
          modalHeading: "Aaj Ka Couple Ritual Share Karein",
          shareOn: "Abhi Share Karein",
          moreApps: "More Apps",
          downloadPng: "Story Card Download (PNG)",
          copyText: "Copy Text",
          copied: "Copied!",
          copiedNotice: "Ritual message copy ho gaya! ✨",
          instaNotice: "Message copy ho gaya! Instagram khul raha hai — Story ya DM mein paste karein ✨",
          pngNotice: "Story image download ho gayi! Instagram Story ya WhatsApp Status par lagayein ✨",
        }
      : {
          badge: "Daily Micro-Habit · Relationship Vitamin",
          today: "(Today)",
          shareBtn: "Share Ritual",
          minLabel: "min ritual",
          done: "Completed today",
          whyShow: "Why couples love this",
          whyHide: "Hide Psychology",
          shareMoreHint: "WhatsApp · Instagram · More",
          modalHeading: "Share Today's Relationship Vitamin",
          shareOn: "Share Instantly On",
          moreApps: "More Apps",
          downloadPng: "Download Story Card (PNG)",
          copyText: "Copy Text",
          copied: "Copied!",
          copiedNotice: "Ritual message copied to clipboard! ✨",
          instaNotice: "Copied caption! Opening Instagram — paste in Story or DM ✨",
          pngNotice: "Story image downloaded! Upload straight to Instagram or WhatsApp Status ✨",
        };

  const handleToggle = () => {
    if (!habit.completed) {
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.7 },
          colors: ["#D4AF37", "#E47A94", "#F9EEC6"],
        });
      } catch {
        // Safe fallback if canvas-confetti is not loaded
      }
    }
    toggleDailyHabit();
  };

  const getShareUrl = () => {
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://github.com/saniyag704-stack/DuoRelationship";
    const params = new URLSearchParams({
      t: localized.title,
      m: localized.actionPrompt,
      c: localized.categoryLabel,
      d: String(habit.estimatedMinutes),
      lang,
    });
    if (state.userName && state.userName !== "You") {
      params.set("from", state.userName);
    }
    if (state.partnerName && state.partnerName !== "Partner") {
      params.set("to", state.partnerName);
    }
    return `${origin}/ritual?${params.toString()}`;
  };

  const buildShareText = () => {
    const hasCustomPartner = state.partnerName && state.partnerName !== "Partner";
    const appUrl = getShareUrl();

    if (lang === "hi") {
      const greeting = hasCustomPartner ? `${state.partnerName} 🤍` : "प्रिय 🤍";
      return `${greeting} चलो आज का यह प्यारा DUO कपल पल साथ निभाएँ ✨\n\n"${localized.title}"\n${localized.actionPrompt}\n\nयह कपल कार्ड खोलें: ${appUrl}`;
    }

    if (lang === "hinglish") {
      const greeting = hasCustomPartner ? `Hey ${state.partnerName} 🤍` : "Hey jaan 🤍";
      return `${greeting} Aaj ka yeh chhota sa DUO couple ritual saath try karein ✨\n\n"${localized.title}"\n${localized.actionPrompt}\n\nYeh Couple Ritual kholo: ${appUrl}`;
    }

    const greeting = hasCustomPartner ? `Hey ${state.partnerName} 🤍` : "Hey love 🤍";
    return `${greeting} Let's try today's DUO Couple Ritual together ✨\n\n"${localized.title}"\n${localized.actionPrompt}\n\nOpen this Couple Ritual: ${appUrl}`;
  };

  const showNotice = (msg: string) => {
    setShareFeedback(msg);
    setTimeout(() => setShareFeedback(null), 3200);
  };

  const copyShareText = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopiedShare(true);
      showNotice(copy.copiedNotice);
      setTimeout(() => setCopiedShare(false), 2000);
      return true;
    } catch {
      showNotice("Select and copy the text manually.");
      return false;
    }
  };

  const handleWhatsAppShare = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(buildShareText())}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleInstagramShare = async () => {
    await copyShareText();
    showNotice(copy.instaNotice);
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
  };

  const handleTelegramShare = () => {
    const appUrl = getShareUrl();
    const url = `https://t.me/share/url?url=${encodeURIComponent(appUrl)}&text=${encodeURIComponent(
      buildShareText()
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleXShare = () => {
    const shortText =
      lang === "hi"
        ? `आज का 1-मिनट कपल पल (DUO 🤍): "${localized.title}"`
        : lang === "hinglish"
        ? `Aaj ka 1-min couple ritual on DUO 🤍: "${localized.title}"`
        : `Today's 1-min couple ritual on DUO 🤍: "${localized.title}"`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortText)}&url=${encodeURIComponent(
      getShareUrl()
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleFacebookShare = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      getShareUrl()
    )}&quote=${encodeURIComponent(buildShareText())}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `DUO · ${localized.title}`,
          text: buildShareText(),
          url: getShareUrl(),
        });
        return;
      } catch {
        // User cancelled or native share unsupported
      }
    }
    await copyShareText();
  };

  const handleDownloadStoryCard = () => {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, "#07080A");
    grad.addColorStop(0.55, "#141019");
    grad.addColorStop(1, "#2B0B14");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = "rgba(212, 175, 55, 0.45)";
    ctx.lineWidth = 4;
    ctx.strokeRect(56, 56, 968, 1238);

    ctx.fillStyle = "#EED795";
    ctx.font = "bold 30px Georgia, 'Noto Sans Devanagari', sans-serif";
    ctx.fillText(
      lang === "hi" ? "DUO · दैनिक कपल पल" : "DUO · DAILY COUPLE RITUAL",
      110,
      160
    );

    ctx.fillStyle = "#F0A8BA";
    ctx.font = "600 24px system-ui, 'Noto Sans Devanagari', sans-serif";
    ctx.fillText(
      `${localized.categoryLabel.toUpperCase()} · ${habit.estimatedMinutes} ${copy.minLabel.toUpperCase()}`,
      110,
      215
    );

    const wrapLines = (text: string, maxWidth: number, font: string) => {
      ctx.font = font;
      const words = text.split(" ");
      const lines: string[] = [];
      let current = "";
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      return lines;
    };

    ctx.fillStyle = "#F4F4F5";
    const titleLines = wrapLines(
      localized.title,
      850,
      "bold 52px Georgia, 'Noto Sans Devanagari', sans-serif"
    );
    let y = 345;
    for (const line of titleLines) {
      ctx.fillText(line, 110, y);
      y += 70;
    }

    y += 38;
    ctx.fillStyle = "#EED795";
    const promptLines = wrapLines(
      `"${localized.actionPrompt}"`,
      850,
      "400 35px Georgia, 'Noto Sans Devanagari', sans-serif"
    );
    for (const line of promptLines) {
      ctx.fillText(line, 110, y);
      y += 54;
    }

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "500 26px system-ui, 'Noto Sans Devanagari', sans-serif";
    ctx.fillText(
      lang === "hi"
        ? "🔒 100% प्राइवेट कपल स्पेस · DUO पर साथ जुड़ें"
        : lang === "hinglish"
        ? "🔒 100% Private Couple Space · DUO par saath try karein"
        : "🔒 100% Private Couple Sanctuary · Try DUO together",
      110,
      1210
    );

    const link = document.createElement("a");
    link.download = "duo-daily-ritual-story.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    showNotice(copy.pngNotice);
  };

  const shareModal =
    showShareModal && isMounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-obsidian-950/85 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowShareModal(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="relative w-full max-w-[94vw] sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-obsidian-900 border border-gold-500/35 p-4 sm:p-6 shadow-2xl space-y-4 my-auto"
            >
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                aria-label="Close share dialog"
                className="absolute top-3.5 right-3.5 p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="space-y-1 pr-8">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-400 flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                  <span>{copy.modalHeading}</span>
                </span>
                <h3 className="font-serif text-lg sm:text-2xl font-bold text-zinc-100 leading-snug">
                  {localized.title}
                </h3>
              </div>

              {/* Localized Preview Card */}
              <div className="rounded-2xl bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-rose-950/40 border border-gold-500/25 p-3.5 sm:p-4 space-y-2">
                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed italic">
                  "{localized.actionPrompt}"
                </p>
                <span className="text-[10px] uppercase tracking-wider text-gold-300 block">
                  {localized.categoryLabel} · {habit.estimatedMinutes} {copy.minLabel}
                </span>
              </div>

              {shareFeedback && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 px-3 py-2 text-xs text-emerald-300 font-medium">
                  {shareFeedback}
                </div>
              )}

              {/* Responsive Social Media Grid */}
              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                  {copy.shareOn}
                </p>

                <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="flex items-center justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 text-xs font-semibold transition-all"
                  >
                    <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <MessageCircle className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span className="truncate">WhatsApp</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleInstagramShare()}
                    className="flex items-center justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-200 hover:bg-rose-500/25 text-xs font-semibold transition-all"
                  >
                    <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <Instagram className="w-4 h-4 text-rose-300 shrink-0" />
                      <span className="truncate">Instagram</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={handleTelegramShare}
                    className="flex items-center justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-2xl bg-sky-500/15 border border-sky-400/30 text-sky-200 hover:bg-sky-500/25 text-xs font-semibold transition-all"
                  >
                    <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <Send className="w-4 h-4 text-sky-300 shrink-0" />
                      <span className="truncate">Telegram</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={handleXShare}
                    className="flex items-center justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-2xl bg-white/5 border border-white/15 text-zinc-200 hover:bg-white/10 text-xs font-semibold transition-all"
                  >
                    <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <Globe className="w-4 h-4 text-gold-300 shrink-0" />
                      <span className="truncate">X / Twitter</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={handleFacebookShare}
                    className="flex items-center justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-2xl bg-blue-500/15 border border-blue-400/30 text-blue-200 hover:bg-blue-500/25 text-xs font-semibold transition-all"
                  >
                    <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <Share2 className="w-4 h-4 text-blue-300 shrink-0" />
                      <span className="truncate">Facebook</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="flex items-center justify-between gap-1.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-2xl bg-gold-500/15 border border-gold-400/35 text-gold-200 hover:bg-gold-500/25 text-xs font-semibold transition-all"
                  >
                    <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-gold-300 shrink-0" />
                      <span className="truncate">{copy.moreApps}</span>
                    </span>
                    <Share2 className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>
                </div>
              </div>

              {/* Bottom Utility Row */}
              <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadStoryCard}
                  className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-gold-500 to-rose-400 text-obsidian-950 font-bold text-xs hover:brightness-110 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{copy.downloadPng}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void copyShareText()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-obsidian-950 border border-white/15 text-zinc-200 hover:border-gold-400/40 text-xs font-semibold transition-all"
                >
                  {copiedShare ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{copy.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copy.copyText}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl bg-obsidian-900/90 border border-gold-500/20 p-4 sm:p-6 shadow-luxury-card backdrop-blur-md">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gold-500/10 border border-gold-500/25 flex items-center justify-center text-gold-400 shrink-0">
              <Heart className="w-4 h-4 fill-gold-400/20" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-gold-400">
                  {copy.badge}
                </span>
                <span className="text-[10px] text-zinc-400 font-light hidden sm:inline">
                  {copy.today}
                </span>
              </div>
              <h4 className="font-serif text-base sm:text-xl text-zinc-100 font-medium leading-snug">
                {localized.title}
              </h4>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500/20 to-gold-500/20 border border-gold-400/35 text-[11px] font-semibold text-gold-200 hover:border-gold-300 transition-all shadow-sm"
              title="Share on WhatsApp, Instagram & Social Media"
            >
              <Share2 className="w-3.5 h-3.5 text-rose-300" />
              <span>{copy.shareBtn}</span>
            </button>

            <button
              type="button"
              onClick={rotateDailyHabit}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-gold-300 hover:bg-white/5 transition-colors"
              title="Try another connection vitamin"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Action Prompt Box */}
        <div
          onClick={handleToggle}
          className={`cursor-pointer rounded-2xl p-3.5 sm:p-5 border transition-all duration-300 ${
            habit.completed
              ? "bg-emerald-950/20 border-emerald-500/40 text-zinc-200"
              : "bg-obsidian-850/80 border-white/5 hover:border-gold-500/30 text-zinc-200"
          }`}
        >
          <div className="flex items-start gap-3">
            <button
              type="button"
              className="mt-0.5 text-gold-400 hover:scale-110 transition-transform shrink-0"
              aria-label={habit.completed ? "Mark incomplete" : "Mark completed"}
            >
              {habit.completed ? (
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400 fill-emerald-950" />
              ) : (
                <Circle className="w-5 h-5 sm:w-6 sm:h-6 text-gold-400/60" />
              )}
            </button>

            <div className="flex-1 min-w-0">
              <p
                className={`text-xs sm:text-base leading-relaxed ${
                  habit.completed ? "line-through text-zinc-400" : "font-normal"
                }`}
              >
                {localized.actionPrompt}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="flex items-center gap-1 text-[11px] text-zinc-400">
                    <Clock className="w-3 h-3" />
                    {habit.estimatedMinutes} {copy.minLabel}
                  </span>
                  <span className="capitalize text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-gold-300 border border-white/5">
                    {localized.categoryLabel}
                  </span>
                </div>

                {habit.completed && (
                  <span className="text-[11px] font-medium text-emerald-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> {copy.done}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Psychological rationale toggle */}
        <div className="mt-3.5 pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowWhy((prev) => !prev)}
            className="flex items-center gap-1.5 text-xs text-gold-400/90 hover:text-gold-300 transition-colors font-medium"
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>{showWhy ? copy.whyHide : copy.whyShow}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            className="text-[11px] text-rose-300 hover:text-rose-200 font-medium inline-flex items-center gap-1"
          >
            <Share2 className="w-3 h-3" />
            <span>{copy.shareMoreHint}</span>
          </button>
        </div>

        {showWhy && (
          <div className="mt-2.5 text-xs text-zinc-300 bg-obsidian-950/70 rounded-xl p-3 border border-gold-500/15 leading-relaxed">
            <p>{localized.psychologicalWhy}</p>
          </div>
        )}
      </div>

      {shareModal}
    </>
  );
}
