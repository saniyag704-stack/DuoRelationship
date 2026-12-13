"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Heart,
  Lightbulb,
  MessageCircle,
  MessageSquarePlus,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  SIM_SCENARIOS,
  detectSimLanguage,
  detectTopic,
  evaluateUserTurn,
  getGuidanceForPartnerMessage,
  type PartnerMood,
  type SimLanguage,
  type SimLanguagePreference,
  type TopicKey,
} from "@/lib/duo-simulator";
import {
  joinSpokenText,
  startVoiceDictation,
  warmUpVoiceDictation,
  type VoiceSessionHandle,
} from "@/lib/voice-dictation";

type Msg = { from: "bot" | "me"; text: string };

interface ConversationSimulatorProps {
  onLogPractice: (payload: {
    originalText: string;
    softenedText: string;
    hinglishText: string;
  }) => void;
  onToast: (message: string) => void;
}

const LANGUAGE_OPTIONS: { key: SimLanguagePreference; label: string }[] = [
  { key: "auto", label: "Auto" },
  { key: "English", label: "English" },
  { key: "Hinglish", label: "Hinglish" },
  { key: "Hindi", label: "हिन्दी" },
];

const MOOD_META: Record<
  PartnerMood,
  {
    dotClass: string;
    textClass: string;
    label: Record<SimLanguage, string>;
  }
> = {
  hurt: {
    dotClass: "bg-rose-400 animate-pulse",
    textClass: "text-rose-400",
    label: {
      English: "Hurt · Angry Mode",
      Hinglish: "Hurt · Gussa Mode",
      Hindi: "आहत · नाराज़गी",
    },
  },
  guarded: {
    dotClass: "bg-amber-300 animate-pulse",
    textClass: "text-amber-300",
    label: {
      English: "Guarded · Listening",
      Hinglish: "Guarded · Sun Rahe Hain",
      Hindi: "सचेत · सुन रहे हैं",
    },
  },
  softening: {
    dotClass: "bg-gold-400",
    textClass: "text-gold-400",
    label: {
      English: "Softening · Opening Up",
      Hinglish: "Pighal Rahe Hain",
      Hindi: "नरम · दिल खुल रहा है",
    },
  },
  connected: {
    dotClass: "bg-emerald-400",
    textClass: "text-emerald-400",
    label: {
      English: "Reassured · Connected",
      Hinglish: "Reassured · Dil Se Connected",
      Hindi: "संतुष्ट · दिल से जुड़ाव",
    },
  },
};

function uiCopy(lang: SimLanguage) {
  if (lang === "Hindi") {
    return {
      subtitle: "पार्टनर के सवालों का दिल से, कपल की भावनाओं के आधार पर साफ़ जवाब देना सीखें।",
      customBtn: "पार्टनर का सवाल लिखें",
      customPlaceholder:
        "पार्टनर ने जो सवाल पूछा है, यहाँ लिखें… (जैसे: तुम मुझे समय क्यों नहीं देते?)",
      customApply: "जवाब देखें",
      warmthLabel: "दिल का जुड़ाव",
      typing: "पार्टनर सोचकर लिख रहे हैं…",
      composerPlaceholder: "दिल से अपना साफ़ जवाब लिखें या कोई सवाल पूछें…",
      coachTitle: "कपल फीलिंग गाइड · साफ़ और दिल से जवाब",
      feelingHeading: "पार्टनर के दिल में अभी क्या चल रहा है",
      guideHeading: "साफ़ जवाब देने का सही तरीका",
      answersHeading: "भावनाओं के आधार पर तैयार साफ़ जवाब",
      fillBtn: "लिखें",
      sendBtn: "भेजें",
      copyBtn: "कॉपी",
      resetBtn: "रीसेट",
      micStart: "बोलकर लिखने के लिए माइक चालू करें",
      micStop: "माइक बंद करें",
      micListening: "सुन रहे हैं… बोलिए",
      micUnsupported: "इस ब्राउज़र में वॉइस टाइपिंग उपलब्ध नहीं है।",
      micDenied: "माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र में माइक allow करें।",
      micMissing: "कोई माइक्रोफ़ोन नहीं मिला। कृपया माइक कनेक्ट करके फिर कोशिश करें।",
      bestReplyLabel: "सबसे बेहतरीन जवाब",
      moreOptions: "अन्य विकल्प",
      hideOptions: "विकल्प छिपाएँ",
      logHint: "बोलने से पहले अभ्यास करने से रिश्ता अनजाने दर्द से सुरक्षित रहता है।",
      logBtn: "अभ्यास सेव करें (+6 Home Clarity)",
      logDone: "आपका अभ्यास रिलेशनशिप स्कोर में जुड़ गया!",
      emptyQuestionToast: "कृपया पहले पार्टनर का सवाल लिखें।",
      copiedToast: "दिल से साफ़ जवाब कॉपी हो गया! ❤️",
      copyErrToast: "ऑटो-कॉपी नहीं हो पाया। कृपया खुद कॉपी करें।",
      logToast: "अभ्यास सेव हो गया! Clarity +6 ✨",
    };
  }
  if (lang === "Hinglish") {
    return {
      subtitle:
        "Partner ke kisi bhi sawaal ka couple feelings ke basis par clear aur dil se jawab do.",
      customBtn: "Partner ka sawaal likho",
      customPlaceholder:
        "Partner ne jo sawaal poocha hai yahan likho… (jaise: Tum mujhe time kyun nahi dete?)",
      customApply: "Jawab dekho",
      warmthLabel: "Dil ka Warmth",
      typing: "Partner type kar rahe hain…",
      composerPlaceholder: "Apna clear aur dil se reply likho…",
      coachTitle: "Couple Feeling Coach · Clear Answers",
      feelingHeading: "Partner ke dil ki asli feeling",
      guideHeading: "Clear jawab kaise dein",
      answersHeading: "Best couple answer",
      fillBtn: "Edit",
      sendBtn: "Send",
      copyBtn: "Copy",
      resetBtn: "Reset",
      micStart: "Bolkar type karne ke liye mic on karein",
      micStop: "Mic band karein",
      micListening: "Sun rahe hain… boliye",
      micUnsupported: "Is browser mein voice typing supported nahi hai.",
      micDenied: "Mic permission nahi mili. Please browser mein mic allow karein.",
      micMissing: "Koi microphone device nahi mila. Please mic connect karke try karein.",
      bestReplyLabel: "Best Reply",
      moreOptions: "More options",
      hideOptions: "Hide options",
      logHint: "Bolne se pehle practice karne se rishta anjaane hurt se bach jaata hai.",
      logBtn: "Practice Log Karein (+6 Clarity on Home)",
      logDone: "Aapke Relationship Alignment Score mein jud gaya!",
      emptyQuestionToast: "Pehle partner ka sawaal likho.",
      copiedToast: "Clear couple reply copy ho gaya! ❤️",
      copyErrToast: "Auto-copy nahi ho paaya. Please manually copy karein.",
      logToast: "Practice save ho gaya! Clarity +6 ✨",
    };
  }
  return {
    subtitle:
      "Rehearse real couple questions and get clear answers rooted in genuine relationship feelings.",
    customBtn: "Ask partner's question",
    customPlaceholder:
      "Paste or type what your partner asked you… (e.g. Why don't you listen to me?)",
    customApply: "Get Clear Answers",
    warmthLabel: "Warmth",
    typing: "AI Partner is typing…",
    composerPlaceholder: "Type your honest, clear response…",
    coachTitle: "Couple Feeling Coach · Clear Answers",
    feelingHeading: "What your partner is really feeling",
    guideHeading: "How to answer clearly",
    answersHeading: "Recommended couple reply",
    fillBtn: "Edit",
    sendBtn: "Send",
    copyBtn: "Copy",
    resetBtn: "Reset",
    micStart: "Start voice typing",
    micStop: "Stop voice typing",
    micListening: "Listening… speak now",
    micUnsupported: "Voice typing is not supported in this browser.",
    micDenied: "Microphone permission denied. Please allow mic access.",
    micMissing: "No microphone found. Please connect a mic and try again.",
    bestReplyLabel: "Best Reply",
    moreOptions: "More options",
    hideOptions: "Hide options",
    logHint: "Practicing before speaking protects your bond from accidental wounds.",
    logBtn: "Log Practice (+6 Clarity on Home)",
    logDone: "Logged to your Relationship Alignment Score!",
    emptyQuestionToast: "Please enter your partner's question first.",
    copiedToast: "Clear couple reply copied! ❤️",
    copyErrToast: "Could not copy automatically. Please copy manually.",
    logToast: "Practice logged! Alignment clarity +6 ✨",
  };
}

type VoiceTarget = "reply" | "question";

function VoiceListeningStatus({ text, level }: { text: string; level: number }) {
  return (
    <div className="flex items-center justify-between gap-2 px-1">
      <p className="text-[11px] text-rose-300 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
        <span>{text}</span>
      </p>
      <div
        className="w-16 h-1.5 rounded-full bg-obsidian-950 border border-white/10 overflow-hidden"
        aria-hidden
      >
        <div
          className="h-full bg-gradient-to-r from-rose-400 to-gold-400 transition-all duration-100"
          style={{ width: `${Math.max(10, level)}%` }}
        />
      </div>
    </div>
  );
}

function VoiceMicButton({
  active,
  size = "md",
  label,
  onClick,
}: {
  active: boolean;
  size?: "sm" | "md";
  label: string;
  onClick: () => void;
}) {
  const dim = size === "sm" ? "w-8 h-8 rounded-lg" : "w-9 h-9 rounded-xl";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${dim} grid place-items-center transition shrink-0 ${
        active
          ? "bg-rose-500/25 border border-rose-400 text-rose-300 animate-pulse"
          : "text-zinc-400 hover:text-gold-300 hover:bg-white/5 border border-transparent"
      }`}
    >
      {active ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
}

export function ConversationSimulator({ onLogPractice, onToast }: ConversationSimulatorProps) {
  const defaultScenario = SIM_SCENARIOS[0];
  const [languagePref, setLanguagePref] = useState<SimLanguagePreference>("auto");
  const [scenarioId, setScenarioId] = useState<string>(defaultScenario.id);
  const [topic, setTopic] = useState<TopicKey>(defaultScenario.topic);
  const [mood, setMood] = useState<PartnerMood>(defaultScenario.initialMood);
  const [warmth, setWarmth] = useState<number>(defaultScenario.initialWarmth);
  const [messages, setMessages] = useState<Msg[]>([
    { from: "bot", text: defaultScenario.openingQuestion.English },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [showCoach, setShowCoach] = useState(true);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showCustomQuestion, setShowCustomQuestion] = useState(false);
  const [customQuestion, setCustomQuestion] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [hasLoggedPractice, setHasLoggedPractice] = useState(false);
  const [listeningTarget, setListeningTarget] = useState<VoiceTarget | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [voiceStatusText, setVoiceStatusText] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasMountedRef = useRef(false);
  const voiceSessionRef = useRef<VoiceSessionHandle | null>(null);
  const listeningTargetRef = useRef<VoiceTarget | null>(null);
  const sessionStateRef = useRef<{
    id: number;
    target: VoiceTarget;
    base: string;
    latest: string;
  } | null>(null);
  const sessionSeqRef = useRef(0);

  const stopVoiceDictation = (discard = false) => {
    listeningTargetRef.current = null;
    if (discard) {
      sessionStateRef.current = null;
    }
    setListeningTarget(null);
    setMicLevel(0);
    setVoiceStatusText(null);
    const session = voiceSessionRef.current;
    voiceSessionRef.current = null;
    session?.stop({ discard });
  };

  useEffect(() => {
    const warmTimer = setTimeout(() => warmUpVoiceDictation(), 1200);
    return () => {
      clearTimeout(warmTimer);
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      stopVoiceDictation(true);
    };
  }, []);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isTyping]);

  const latestPartnerMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].from === "bot") return messages[i].text;
    }
    return defaultScenario.openingQuestion.English;
  }, [messages, defaultScenario.openingQuestion.English]);

  const latestUserMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].from === "me") return messages[i].text;
    }
    return undefined;
  }, [messages]);

  const activeLang: SimLanguage = useMemo(() => {
    if (languagePref !== "auto") return languagePref;
    return detectSimLanguage(latestUserMessage ?? latestPartnerMessage, "auto");
  }, [languagePref, latestUserMessage, latestPartnerMessage]);

  const guidance = useMemo(
    () =>
      getGuidanceForPartnerMessage(
        latestPartnerMessage,
        languagePref,
        topic,
        mood,
        latestUserMessage,
      ),
    [latestPartnerMessage, languagePref, topic, mood, latestUserMessage],
  );

  const labels = useMemo(() => uiCopy(activeLang), [activeLang]);
  const moodMeta = MOOD_META[mood];

  const toggleVoiceDictation = (target: VoiceTarget) => {
    if (listeningTargetRef.current === target) {
      stopVoiceDictation(false);
      return;
    }

    stopVoiceDictation(true);

    const sessionState = {
      id: ++sessionSeqRef.current,
      target,
      base: target === "reply" ? input : customQuestion,
      latest: "",
    };
    sessionStateRef.current = sessionState;
    listeningTargetRef.current = target;
    setListeningTarget(target);

    const setTargetValue = (value: string) => {
      if (target === "reply") {
        setInput(value);
      } else {
        setCustomQuestion(value);
      }
    };

    void startVoiceDictation({
      lang: activeLang,
      explicitPref: languagePref,
      onStatusChange: (status) => {
        if (listeningTargetRef.current === target) setVoiceStatusText(status);
      },
      onLevel: (lvl) => {
        if (listeningTargetRef.current === target) setMicLevel(lvl);
      },
      onLiveTranscript: (spoken) => {
        if (sessionStateRef.current?.id !== sessionState.id) return;
        sessionState.latest = spoken;
        setTargetValue(joinSpokenText(sessionState.base, spoken));
      },
      onSegmentBreak: () => {
        if (sessionStateRef.current?.id !== sessionState.id) return;
        sessionState.base = joinSpokenText(sessionState.base, sessionState.latest);
        sessionState.latest = "";
      },
      onFinalChunk: (chunkText) => {
        if (sessionStateRef.current?.id !== sessionState.id) return;
        const nextBase = joinSpokenText(sessionState.base, chunkText);
        sessionState.base = nextBase;
        sessionState.latest = "";
        setTargetValue(nextBase);
      },
      onError: (kind) => {
        if (kind === "no-mic") {
          onToast(labels.micMissing);
        } else if (kind === "denied") {
          onToast(labels.micDenied);
        } else {
          onToast(labels.micUnsupported);
        }
      },
      onStop: () => {
        if (listeningTargetRef.current === target) {
          listeningTargetRef.current = null;
          setListeningTarget(null);
          setMicLevel(0);
          setVoiceStatusText(null);
          voiceSessionRef.current = null;
        }
      },
    }).then((handle) => {
      if (listeningTargetRef.current !== target) {
        handle.stop({ discard: true });
        return;
      }
      voiceSessionRef.current = handle;
    });
  };

  const selectScenario = (id: string, nextPref: SimLanguagePreference = languagePref) => {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    const sc = SIM_SCENARIOS.find((s) => s.id === id) ?? defaultScenario;
    const resolvedLang: SimLanguage = nextPref === "auto" ? activeLang : nextPref;
    setScenarioId(sc.id);
    setTopic(sc.topic);
    setMood(sc.initialMood);
    setWarmth(sc.initialWarmth);
    setMessages([{ from: "bot", text: sc.openingQuestion[resolvedLang] }]);
    setIsTyping(false);
    setNudge(null);
    setShowCoach(true);
    setShowMoreOptions(false);
    setHasLoggedPractice(false);
  };

  const handleLanguageChange = (nextPref: SimLanguagePreference) => {
    setLanguagePref(nextPref);
    setNudge(null);
    setShowMoreOptions(false);
    const hasUserMessages = messages.some((m) => m.from === "me");
    if (!hasUserMessages && scenarioId !== "custom") {
      const sc = SIM_SCENARIOS.find((s) => s.id === scenarioId);
      if (sc) {
        const targetLang: SimLanguage = nextPref === "auto" ? "English" : nextPref;
        setMessages([{ from: "bot", text: sc.openingQuestion[targetLang] }]);
      }
    }
  };

  const applyCustomQuestion = () => {
    stopVoiceDictation(true);
    const q = customQuestion.trim();
    if (q.length < 3) {
      onToast(labels.emptyQuestionToast);
      return;
    }
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    const detectedTopic = detectTopic(q, "general");
    setScenarioId("custom");
    setTopic(detectedTopic);
    setMood("hurt");
    setWarmth(28);
    setMessages([{ from: "bot", text: q }]);
    setIsTyping(false);
    setNudge(null);
    setShowCoach(true);
    setShowMoreOptions(false);
    setShowCustomQuestion(false);
    setCustomQuestion("");
    setHasLoggedPractice(false);
  };

  const sendMessage = (overrideText?: string) => {
    stopVoiceDictation(true);
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend || isTyping) return;

    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    const prevPartnerReplies = messages.filter((m) => m.from === "bot").map((m) => m.text);
    const userTurnCount = messages.filter((m) => m.from === "me").length;

    setMessages((m) => [...m, { from: "me", text: textToSend }]);
    if (!overrideText) setInput("");
    setShowMoreOptions(false);
    setIsTyping(true);
    setHasLoggedPractice(false);

    const result = evaluateUserTurn({
      userMessage: textToSend,
      lastPartnerMessage: latestPartnerMessage,
      history: messages,
      topic,
      mood,
      warmth,
      turnCount: userTurnCount,
      languagePref,
      usedPartnerReplies: prevPartnerReplies,
    });

    replyTimerRef.current = setTimeout(() => {
      setMessages((m) => [...m, { from: "bot", text: result.partnerReply }]);
      setMood(result.nextMood);
      setWarmth(result.nextWarmth);
      setTopic(result.nextTopic);
      setNudge(result.nudge);
      setIsTyping(false);
    }, 550);
  };

  const copyAnswer = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onToast(labels.copiedToast);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onToast(labels.copyErrToast);
    }
  };

  const resetChat = () => {
    stopVoiceDictation(true);
    if (scenarioId === "custom") {
      selectScenario(defaultScenario.id);
    } else {
      selectScenario(scenarioId);
    }
  };

  const handleLogPractice = () => {
    if (hasLoggedPractice) return;
    const lastUser =
      [...messages].reverse().find((m) => m.from === "me")?.text ?? latestPartnerMessage;
    const bestAnswer = guidance.answers[0]?.text ?? lastUser;
    onLogPractice({
      originalText: latestPartnerMessage,
      softenedText: lastUser,
      hinglishText: bestAnswer,
    });
    setHasLoggedPractice(true);
    onToast(labels.logToast);

    try {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.5 },
        colors: ["#D4AF37", "#4EBA88", "#E47A94"],
      });
    } catch {
      // ignore
    }
  };

  const hasRepliedAtLeastOnce = messages.some((m) => m.from === "me");

  return (
    <section className="space-y-4 pt-4 border-t border-white/5">
      {/* Header + Language Toggle + Reset */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
              <MessageCircle className="w-4 h-4" />
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-zinc-100">
              Safe Conversation Simulator
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-2xl mt-1">
            {labels.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-obsidian-900 border border-gold-500/25 shadow-sm">
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = languagePref === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleLanguageChange(opt.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? "bg-gradient-to-r from-gold-500 to-rose-400 text-obsidian-950 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={resetChat}
            title={labels.resetBtn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 border border-white/10 text-xs text-zinc-300 hover:border-gold-500/35 hover:text-gold-300 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{labels.resetBtn}</span>
          </button>
        </div>
      </div>

      {/* Scenario Chips + Custom Partner Question */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setShowCustomQuestion((v) => !v)}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
            showCustomQuestion || scenarioId === "custom"
              ? "bg-gold-500/20 border-gold-400 text-gold-200 shadow-sm"
              : "bg-obsidian-900/90 border-gold-500/30 text-gold-300 hover:border-gold-400"
          }`}
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          <span>{labels.customBtn}</span>
        </button>

        {SIM_SCENARIOS.map((sc) => {
          const active = scenarioId === sc.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setShowCustomQuestion(false);
                selectScenario(sc.id);
              }}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                active
                  ? "bg-rose-500/20 border-rose-400 text-rose-200 shadow-rose-glow/10"
                  : "bg-obsidian-900/70 border-white/5 hover:border-gold-500/25 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {sc.title[activeLang]}
            </button>
          );
        })}
      </div>

      {/* Custom Partner Question Input */}
      {showCustomQuestion && (
        <div className="rounded-2xl border border-gold-500/35 bg-obsidian-900/95 p-4 space-y-2.5 shadow-luxury-card">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-wider text-gold-300 font-semibold inline-flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              {labels.customBtn}
            </span>
            <button
              type="button"
              onClick={() => {
                if (listeningTarget === "question") stopVoiceDictation();
                setShowCustomQuestion(false);
              }}
              className="text-zinc-400 hover:text-gold-300"
              aria-label="Close custom question input"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center gap-1.5 rounded-xl bg-obsidian-950 border border-white/10 px-3 py-1.5 focus-within:border-gold-400/60">
              <input
                value={customQuestion}
                onChange={(e) => {
                  const val = e.target.value;
                  if (sessionStateRef.current?.target === "question") {
                    sessionStateRef.current.base = val;
                    sessionStateRef.current.latest = "";
                  }
                  setCustomQuestion(val);
                }}
                onKeyDown={(e) => e.key === "Enter" && applyCustomQuestion()}
                placeholder={labels.customPlaceholder}
                className="flex-1 bg-transparent py-1 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <VoiceMicButton
                active={listeningTarget === "question"}
                size="sm"
                label={listeningTarget === "question" ? labels.micStop : labels.micStart}
                onClick={() => toggleVoiceDictation("question")}
              />
            </div>
            <button
              type="button"
              onClick={applyCustomQuestion}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-gold-500 to-rose-400 text-obsidian-950 text-xs font-bold hover:brightness-110 active:scale-95 transition shrink-0"
            >
              {labels.customApply}
            </button>
          </div>
          {listeningTarget === "question" && (
            <VoiceListeningStatus text={voiceStatusText ?? labels.micListening} level={micLevel} />
          )}
        </div>
      )}

      {/* Live AI Partner Chat Window */}
      <div className="rounded-3xl border border-gold-500/25 bg-obsidian-900/90 p-4 sm:p-5 shadow-luxury-card">
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full grid place-items-center bg-gold-500/15 border border-gold-400/40 shrink-0">
              <span className="text-gold-300 text-xs font-bold">AI</span>
            </div>
            <div>
              <p className="text-sm text-zinc-100 font-semibold">AI Partner</p>
              <p className={`text-[11px] flex items-center gap-1.5 ${moodMeta.textClass}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${moodMeta.dotClass}`} />
                <span>{moodMeta.label[activeLang]}</span>
              </p>
            </div>
          </div>

          <div className="text-right min-w-[104px]">
            <div className="flex items-center justify-end gap-1 text-[10px] uppercase tracking-wider text-zinc-400">
              <Heart className="w-3 h-3 text-rose-400" />
              <span>{labels.warmthLabel}</span>
              <span className="text-gold-300 font-bold">{warmth}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-24 ml-auto rounded-full bg-obsidian-950 border border-white/5 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-400 to-gold-400 transition-all duration-500"
                style={{ width: `${warmth}%` }}
              />
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="py-4 space-y-3 min-h-[210px] max-h-[360px] overflow-y-auto">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                  m.from === "me"
                    ? "bg-gradient-to-r from-gold-500 to-gold-400 text-obsidian-950 rounded-br-sm font-semibold shadow-sm"
                    : "bg-obsidian-950/80 text-zinc-100 rounded-bl-sm border border-white/10"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-obsidian-950/80 border border-white/10 text-xs text-zinc-400 inline-flex items-center gap-2">
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-bounce" />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-bounce"
                    style={{ animationDelay: "0.15s" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-bounce"
                    style={{ animationDelay: "0.3s" }}
                  />
                </span>
                <span>{labels.typing}</span>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {nudge && (
          <div className="mt-1 pt-3 border-t border-white/5 flex items-center gap-2 text-xs text-gold-300">
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-gold-400" />
            <span>{nudge}</span>
          </div>
        )}

        {/* Composer */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center gap-2 rounded-2xl bg-obsidian-950 border border-white/10 p-1.5 pl-3 focus-within:border-gold-400/50">
            <input
              value={input}
              onChange={(e) => {
                const val = e.target.value;
                if (sessionStateRef.current?.target === "reply") {
                  sessionStateRef.current.base = val;
                  sessionStateRef.current.latest = "";
                }
                setInput(val);
              }}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder={labels.composerPlaceholder}
              className="flex-1 bg-transparent py-2 text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            <VoiceMicButton
              active={listeningTarget === "reply"}
              size="md"
              label={listeningTarget === "reply" ? labels.micStop : labels.micStart}
              onClick={() => toggleVoiceDictation("reply")}
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={isTyping || !input.trim()}
              aria-label="Send reply"
              className="w-10 h-10 rounded-xl bg-gradient-to-r from-gold-500 to-rose-400 text-obsidian-950 grid place-items-center hover:brightness-110 active:scale-95 transition disabled:opacity-45 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          {listeningTarget === "reply" && (
            <VoiceListeningStatus text={voiceStatusText ?? labels.micListening} level={micLevel} />
          )}
        </div>
      </div>

      {/* Couple Feeling Coach & Clear Answers */}
      {showCoach ? (
        <div className="rounded-3xl border border-gold-500/30 bg-gradient-to-b from-obsidian-900 via-obsidian-850 to-obsidian-900 p-4 sm:p-5 relative shadow-luxury-card space-y-4">
          <button
            type="button"
            onClick={() => setShowCoach(false)}
            aria-label="Hide coach"
            className="absolute top-4 right-4 text-zinc-400 hover:text-gold-300"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 pr-6">
            <Lightbulb className="w-4 h-4 text-gold-400 shrink-0" />
            <p className="text-[11px] uppercase tracking-wider text-gold-300 font-bold">
              {labels.coachTitle}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-rose-500/20 bg-obsidian-950/70 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-rose-300 font-semibold mb-1">
                {labels.feelingHeading}
              </p>
              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                {guidance.partnerFeeling}
              </p>
            </div>
            <div className="rounded-2xl border border-gold-500/20 bg-obsidian-950/70 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-gold-300 font-semibold mb-1">
                {labels.guideHeading}
              </p>
              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                {guidance.clearAnswerGuide}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                {labels.answersHeading}
              </p>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gold-500/15 border border-gold-400/35 text-gold-300">
                ✨ {labels.bestReplyLabel}
              </span>
            </div>

            {guidance.answers.slice(0, 1).map((ans) => (
              <div
                key={ans.id}
                className="rounded-2xl border border-gold-400/40 bg-obsidian-950/90 p-4 shadow-sm transition hover:border-gold-400/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] uppercase tracking-wider text-gold-300 font-bold">
                    {ans.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyAnswer(ans.id, ans.text)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] text-zinc-300 hover:text-gold-300 border border-white/10 transition"
                    >
                      {copiedId === ans.id ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{labels.copyBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInput(ans.text)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] text-gold-300 border border-gold-500/30 hover:bg-gold-500/10 transition"
                    >
                      {labels.fillBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendMessage(ans.text)}
                      disabled={isTyping}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-gradient-to-r from-gold-500 to-rose-400 text-obsidian-950 hover:brightness-110 transition disabled:opacity-50"
                    >
                      <Send className="w-3 h-3" />
                      <span>{labels.sendBtn}</span>
                    </button>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-zinc-100 leading-relaxed">{ans.text}</p>
              </div>
            ))}

            {guidance.answers.length > 1 && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  aria-expanded={showMoreOptions}
                  onClick={() => setShowMoreOptions((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold-500/25 bg-obsidian-950/70 px-3 py-1.5 text-xs font-medium text-gold-300 hover:border-gold-400/50 transition-all"
                >
                  <span>
                    {showMoreOptions
                      ? labels.hideOptions
                      : `${labels.moreOptions} (${guidance.answers.length - 1})`}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      showMoreOptions ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {showMoreOptions &&
                  guidance.answers.slice(1).map((ans) => (
                    <div
                      key={ans.id}
                      className="rounded-2xl border border-gold-500/20 bg-obsidian-950/75 p-3.5 transition hover:border-gold-400/40 animate-fade-in"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-gold-300 font-bold">
                          {ans.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void copyAnswer(ans.id, ans.text)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] text-zinc-300 hover:text-gold-300 border border-white/10 transition"
                          >
                            {copiedId === ans.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{labels.copyBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setInput(ans.text)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] text-gold-300 border border-gold-500/30 hover:bg-gold-500/10 transition"
                          >
                            {labels.fillBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => sendMessage(ans.text)}
                            disabled={isTyping}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-gradient-to-r from-gold-500 to-rose-400 text-obsidian-950 hover:brightness-110 transition disabled:opacity-50"
                          >
                            <Send className="w-3 h-3" />
                            <span>{labels.sendBtn}</span>
                          </button>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">{ans.text}</p>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {hasRepliedAtLeastOnce && (
            <div className="pt-3 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-zinc-400">{labels.logHint}</span>
              {!hasLoggedPractice ? (
                <button
                  type="button"
                  onClick={handleLogPractice}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gold-500/20 border border-gold-400 text-gold-300 font-semibold text-xs hover:bg-gold-500/30 transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{labels.logBtn}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{labels.logDone}</span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowCoach(true)}
          className="w-full py-2.5 rounded-2xl bg-obsidian-900 border border-gold-500/25 text-xs text-gold-300 hover:border-gold-400 inline-flex items-center justify-center gap-2 transition"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>{labels.coachTitle}</span>
        </button>
      )}
    </section>
  );
}
