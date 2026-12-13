import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Flame,
  Globe,
  Heart,
  MessageCircle,
  MessageSquareQuote,
  Pencil,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { DailyMicroHabitCard } from "@/components/daily-micro-habit-card";
import { PartnerView, type Track } from "@/components/duo-card";
import { EmotionalAlignmentMeter } from "@/components/emotional-alignment-meter";
import { QuickStatsRow } from "@/components/home/QuickStatsRow";
import {
  decodeRitualFromSearch,
  hasSharedRitualParams,
  SharedRitualView,
  type SharedRitualData,
} from "@/components/shared-ritual-view";
import { COUPLE_VIBE_ARCHETYPES, WeeklyVibeReport } from "@/components/weekly-vibe-report";
import {
  DUO_ACTIVITY_EVENT,
  EMPTY_DUO_ACTIVITY,
  readDuoActivityState,
  recordPracticeActivity,
  type DuoActivityState,
} from "@/lib/duo-activity";
import {
  decodeCardFromSearch,
  fetchStoredCard,
  isCardLink,
  type DuoCardPayload,
} from "@/lib/duo-link";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DUO — Your AI Relationship Coach" },
      {
        name: "description",
        content:
          "Couple Emotional Co-Pilot: decode chats, align emotionally, practice daily rituals, and share your Love DNA privately.",
      },
      { property: "og:title", content: "DUO — Your AI Relationship Coach" },
      {
        property: "og:description",
        content:
          "Read the feeling beneath cold texts, rehearse hard conversations safely, and celebrate your bond every day.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const DEFAULT_USER_NAME = "";
const COUPLE_NAMES_STORAGE_KEY = "duo_couple_names_v1";

type HomeLang = "en" | "hinglish" | "hi";
type CheckInMoodId = "confused" | "talk" | "angry" | "miss" | "calm";
type FeatureRoute = "/decode" | "/rizz" | "/simulator";

interface CheckInMood {
  id: CheckInMoodId;
  emoji: string;
  label: Record<HomeLang, string>;
  empathy: Record<HomeLang, string>;
  cta: Record<HomeLang, string>;
  targetRoute: FeatureRoute;
}

const CHECKIN_MOODS: CheckInMood[] = [
  {
    id: "confused",
    emoji: "🥺",
    label: {
      en: "Dry reply / Overthinking",
      hinglish: "Cold reply / Overthinking",
      hi: "रूखा जवाब / उलझन",
    },
    empathy: {
      en: "A short 'k' or silence rarely means they stopped caring — let's uncover what's beneath it.",
      hinglish:
        "'k' ya silence ka matlab hamesha pyaar kam hona nahi hota — aao unki asli feeling dekhein.",
      hi: "छोटे जवाब या चुप्पी का मतलब हमेशा प्यार कम होना नहीं होता — आइए असली भावना समझें।",
    },
    cta: {
      en: "Decode Their Chat Now",
      hinglish: "Decode Karke Dekho",
      hi: "चैट डिकोड करें",
    },
    targetRoute: "/decode",
  },
  {
    id: "talk",
    emoji: "💬",
    label: {
      en: "Want to talk gently",
      hinglish: "Baat karni hai safely",
      hi: "दिल की बात रखनी है",
    },
    empathy: {
      en: "Practice saying what's on your heart with AI Partner first so the real talk brings you closer.",
      hinglish: "Bolne se pehle AI Partner ke saath dry run karo — taaki asli baat pyaar se ho.",
      hi: "कहने से पहले AI पार्टनर के साथ अभ्यास करें ताकि असली बातचीत प्यार बढ़ाए।",
    },
    cta: {
      en: "Open Couple Simulator",
      hinglish: "Simulator Kholo",
      hi: "सिम्युलेटर खोलें",
    },
    targetRoute: "/simulator",
  },
  {
    id: "angry",
    emoji: "😤",
    label: {
      en: "Hurt or angry",
      hinglish: "Hurt ya gussa aa raha",
      hi: "आहत या नाराज़ हूँ",
    },
    empathy: {
      en: "Pause 10 seconds before hitting send. DUO keeps your truth intact while removing hurt.",
      hinglish:
        "Gusse mein bhejne se pehle 10 second ruko — DUO aapki baat pyaar aur izzat ke saath likhega.",
      hi: "गुस्से में भेजने से पहले 10 सेकंड रुकें — DUO आपकी बात को बिना चोट पहुँचाए साफ़ लिख देगा।",
    },
    cta: {
      en: "Soften My Message",
      hinglish: "Message Soften Karein",
      hi: "मैसेज नरम करें",
    },
    targetRoute: "/rizz",
  },
  {
    id: "miss",
    emoji: "😔",
    label: {
      en: "Missing closeness",
      hinglish: "Distance lag raha hai",
      hi: "दूरी महसूस हो रही है",
    },
    empathy: {
      en: "One warm, unpressured gesture can melt days of busyness. Send a heartfelt DUO Card right now.",
      hinglish:
        "Ek pyaara gesture dino ki doori mita sakta hai — abhi ek dil se Peace Card ya hug bhejo.",
      hi: "एक प्यारा एहसास कई दिनों की दूरी मिटा सकता है — अभी एक प्यारा कार्ड या हग भेजें।",
    },
    cta: {
      en: "Create Peace Card 🤍",
      hinglish: "Peace Card Bhejo 🤍",
      hi: "प्यारा कार्ड भेजें 🤍",
    },
    targetRoute: "/rizz",
  },
  {
    id: "calm",
    emoji: "💛",
    label: {
      en: "Feeling loving today",
      hinglish: "Bond aur strong karna hai",
      hi: "प्यार और बढ़ाना है",
    },
    empathy: {
      en: "Great relationships are built on calm days — practice a loving conversation or celebrate your bond.",
      hinglish:
        "Acche dinon mein kiya gaya pyaar rishte ko mazboot banata hai — Simulator mein nayi baat try karo.",
      hi: "अच्छे दिनों की छोटी कोशिशें रिश्ते को अटूट बनाती हैं — सिम्युलेटर में प्यार भरी बातचीत करें।",
    },
    cta: {
      en: "Open Couple Space ✨",
      hinglish: "Couple Space Kholo ✨",
      hi: "कपल स्पेस खोलें ✨",
    },
    targetRoute: "/simulator",
  },
];

function homeCopy(lang: HomeLang) {
  if (lang === "hi") {
    return {
      pill: "कपल इमोशनल स्पेस · 100% प्राइवेट",
      headline: "छोटी सी ग़लतफ़हमी को प्यार से जीतें।",
      subtext:
        "चैट का असली मतलब समझें, गुस्से वाले शब्दों को संभालें, और हर दिन एक-दूसरे के और क़रीब आएँ।",
      primaryCta: "चैट डिकोड करें",
      sampleCta: "Hinglish डेमो देखें",
      checkInTitle: "अभी आपके दिल में क्या चल रहा है?",
      magicBeforeLabel: "पार्टनर का मैसेज:",
      magicBeforeText: '"Ok, fine. Busy hoon."',
      magicAfterLabel: "DUO दिल की समझ:",
      magicAfterText:
        '"नाराज़गी से ज़्यादा थकान है — 10 सेकंड का प्यार भरा भरोसा सब ठीक कर देगा 🤍"',
      suiteTitle: "DUO आपके रिश्ते के लिए क्या-क्या करता है",
    };
  }
  if (lang === "hinglish") {
    return {
      pill: "Couple Emotional Co-Pilot · Private Vault",
      headline: "Chhoti si galtfahmi ko pyaar se jeeto.",
      subtext:
        "Partner ke message ki asli feeling samjho, bolne se pehle practice karo, aur roz thoda aur paas aao.",
      primaryCta: "Decode Chat Screenshot",
      sampleCta: "Try Hinglish Sample",
      checkInTitle: "Abhi tumhare dil mein kya chal raha hai?",
      magicBeforeLabel: "Partner ne likha:",
      magicBeforeText: '"Ok, fine. Busy hoon."',
      magicAfterLabel: "DUO Asli Feeling:",
      magicAfterText:
        '"Yeh doori nahi, thakaan hai — aapka ek chhota pyaara text sab shaant kar dega 🤍"',
      suiteTitle: "Aapke Rishte Ke Liye DUO Ki 4 Shaktiyaan",
    };
  }
  return {
    pill: "Couple Emotional Co-Pilot · Private Sanctuary",
    headline: "Protect your love before a text turns into distance.",
    subtext:
      "Read the feeling beneath cold texts, rehearse hard conversations safely, and build a daily bond neither of you wants to live without.",
    primaryCta: "Decode Chat Screenshot",
    sampleCta: "Try Hinglish Sample",
    checkInTitle: "How is your heart feeling right now?",
    magicBeforeLabel: "Partner texted:",
    magicBeforeText: '"Ok, fine. Busy hoon."',
    magicAfterLabel: "DUO Reveals:",
    magicAfterText:
      '"Overwhelmed, not rejecting you — one warm 10-second check-in melts the wall 🤍"',
    suiteTitle: "Everything DUO Does For You Two",
  };
}

const LANG_OPTIONS: Array<{ id: HomeLang; label: string }> = [
  { id: "hinglish", label: "Hinglish" },
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी" },
];

function SharedCardGate({ card, onClose }: { card: DuoCardPayload; onClose: () => void }) {
  const track: Track = card.audioUrl
    ? { kind: "custom", url: card.audioUrl, name: card.trackName || "Your song" }
    : {
        kind: "preset",
        key: card.song.id,
        name: card.song.name,
        url: card.song.url,
        freqs: card.song.freqs,
      };
  return (
    <PartnerView
      message={card.message}
      expiresAt={card.expiresAt}
      memories={card.images}
      track={track}
      mediaUrl={card.mediaUrl}
      mediaType={card.mediaType}
      onClose={onClose}
    />
  );
}

function Home() {
  const navigate = useNavigate();
  const [lang, setLang] = useState<HomeLang>("hinglish");
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const [selectedMoodId, setSelectedMoodId] = useState<CheckInMoodId>("confused");
  const [sharedCard, setSharedCard] = useState<DuoCardPayload | null>(null);
  const [sharedRitual, setSharedRitual] = useState<SharedRitualData | null>(null);
  const [userName, setUserName] = useState(DEFAULT_USER_NAME);
  const [partnerName, setPartnerName] = useState("");
  const [draftUserName, setDraftUserName] = useState(DEFAULT_USER_NAME);
  const [draftPartnerName, setDraftPartnerName] = useState("");
  const [editingNames, setEditingNames] = useState(false);
  const [activity, setActivity] = useState<DuoActivityState>(EMPTY_DUO_ACTIVITY);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncActivity = () => setActivity(readDuoActivityState());
    syncActivity();
    window.addEventListener(DUO_ACTIVITY_EVENT, syncActivity);
    window.addEventListener("storage", syncActivity);
    return () => {
      window.removeEventListener(DUO_ACTIVITY_EVENT, syncActivity);
      window.removeEventListener("storage", syncActivity);
    };
  }, []);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLangMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [langMenuOpen]);

  const nameUi =
    lang === "hi"
      ? {
          editBtn: partnerName ? "नाम बदलें" : "नाम जोड़ें",
          title: "कपल प्रोफ़ाइल सेट करें",
          userLabel: "आपका नाम",
          partnerLabel: "पार्टनर का नाम",
          userPlaceholder: "जैसे: सानिया",
          partnerPlaceholder: "जैसे: आरव / पार्टनर",
          saveBtn: "नाम सेव करें",
          cancelBtn: "बंद करें",
          savedToast: "दोनों नाम सेव हो गए! ✨",
        }
      : lang === "hinglish"
        ? {
            editBtn: partnerName ? "Edit Names" : "Add Names",
            title: "Couple Names Save Karein",
            userLabel: "Aapka Naam",
            partnerLabel: "Partner Ka Naam",
            userPlaceholder: "e.g. Saniya",
            partnerPlaceholder: "e.g. Aarav / Jaan",
            saveBtn: "Save Names",
            cancelBtn: "Cancel",
            savedToast: "Aapka aur Partner ka naam save ho gaya! ✨",
          }
        : {
            editBtn: partnerName ? "Edit Names" : "Add Names",
            title: "Set Your Couple Names",
            userLabel: "Your Name",
            partnerLabel: "Partner's Name",
            userPlaceholder: "e.g. Saniya",
            partnerPlaceholder: "e.g. Aarav / Love",
            saveBtn: "Save Names",
            cancelBtn: "Cancel",
            savedToast: "Couple names saved! ✨",
          };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(COUPLE_NAMES_STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { userName?: string; partnerName?: string };
      const nextUser = parsed.userName?.trim() || DEFAULT_USER_NAME;
      const nextPartner = parsed.partnerName?.trim() || "";
      setUserName(nextUser);
      setPartnerName(nextPartner);
      setDraftUserName(nextUser);
      setDraftPartnerName(nextPartner);
    } catch {
      // Ignore invalid stored JSON
    }
  }, []);

  const handleSaveNames = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = draftUserName.trim() || DEFAULT_USER_NAME;
    const cleanPartner = draftPartnerName.trim();
    setUserName(cleanUser);
    setPartnerName(cleanPartner);
    setDraftUserName(cleanUser);
    setDraftPartnerName(cleanPartner);
    setEditingNames(false);
    try {
      window.localStorage.setItem(
        COUPLE_NAMES_STORAGE_KEY,
        JSON.stringify({ userName: cleanUser, partnerName: cleanPartner }),
      );
    } catch {
      // Ignore storage quota errors
    }
    toast.success(nameUi.savedToast);
  };

  const copy = homeCopy(lang);
  const activeMood = CHECKIN_MOODS.find((m) => m.id === selectedMoodId) ?? CHECKIN_MOODS[0];

  const goToFeature = (route: FeatureRoute) => {
    if (route === "/rizz") {
      void navigate({ to: "/rizz", search: { intensity: "deep", style: "mature" } });
      return;
    }
    void navigate({ to: route });
  };

  const superpowers: Array<{
    id: string;
    icon: typeof ScanEye;
    badge: string;
    title: string;
    desc: string;
    accent: string;
    iconColor: string;
    route: FeatureRoute;
  }> = [
    {
      id: "decode",
      icon: ScanEye,
      badge: "8 sec",
      title: lang === "hi" ? "चैट एक्स-रे (Decode)" : "Psychological X-Ray",
      desc:
        lang === "hi"
          ? "स्क्रीनशॉट या मैसेज के पीछे छिपी असली भावना और सही जवाब जानें।"
          : lang === "hinglish"
            ? "Screenshot ya cold reply ke peeche ki asli feeling aur best next reply paayein."
            : "Upload a screenshot or text to uncover hidden needs and loving replies.",
      accent: "border-gold-500/25 hover:border-gold-400/55",
      iconColor: "text-gold-400 bg-gold-500/10 border-gold-500/25",
      route: "/decode",
    },
    {
      id: "sim",
      icon: MessageCircle,
      badge: "AI Partner",
      title: lang === "hi" ? "सेफ़ कपल सिम्युलेटर" : "Safe Couple Simulator",
      desc:
        lang === "hi"
          ? "मुश्किल बात करने से पहले हिंदी, Hinglish या English में अभ्यास करें।"
          : lang === "hinglish"
            ? "Partner se baat karne se pehle Hindi, Hinglish ya English mein dry run karein."
            : "Rehearse tough talks with AI Partner in English, Hinglish, or Hindi.",
      accent: "border-rose-500/25 hover:border-rose-400/55",
      iconColor: "text-rose-400 bg-rose-500/10 border-rose-500/25",
      route: "/simulator",
    },
    {
      id: "rewrite",
      icon: ShieldCheck,
      badge: "Zero Ego",
      title: lang === "hi" ? "भेजने से पहले (Soften)" : "Spark",
      desc:
        lang === "hi"
          ? "गुस्से वाले मैसेज को बिना बात दबाए प्यार और समझदारी में बदलें।"
          : lang === "hinglish"
            ? "Dil ki maafi aur pyaari lines ko bina ego ke sahi words mein likhein."
            : "Craft mature, genuine apologies and loving messages without losing yourself.",
      accent: "border-emerald-500/25 hover:border-emerald-400/55",
      iconColor: "text-emerald-400 bg-emerald-500/10 border-emerald-500/25",
      route: "/rizz",
    },
    {
      id: "card",
      icon: Sparkles,
      badge: "Peace Card",
      title: lang === "hi" ? "म्यूज़िक, फ़ोटो और DUO कार्ड" : "Memories & DUO Card",
      desc:
        lang === "hi"
          ? "अपनी तस्वीरों और गाने के साथ 7-दिन वाला प्यार भरा कपल कार्ड भेजें।"
          : lang === "hinglish"
            ? "Apni photos aur pasandida gaane ke saath secret Peace Card share karein."
            : "Send a self-destructing DUO Card with your own memories and song.",
      accent: "border-amber-500/25 hover:border-amber-400/55",
      iconColor: "text-amber-300 bg-amber-500/10 border-amber-500/25",
      route: "/rizz",
    },
  ];

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isCardLink(window.location.search)) {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("id");
      if (id) {
        fetchStoredCard(id)
          .then(setSharedCard)
          .catch(() => setSharedCard(decodeCardFromSearch(window.location.search)));
        return;
      }
      setSharedCard(decodeCardFromSearch(window.location.search));
      return;
    }
    if (hasSharedRitualParams(window.location.search)) {
      setSharedRitual(decodeRitualFromSearch(window.location.search, "hinglish"));
    }
  }, []);

  if (sharedCard) {
    return (
      <SharedCardGate
        card={sharedCard}
        onClose={() => {
          setSharedCard(null);
          window.history.replaceState(null, "", import.meta.env.BASE_URL || "/");
        }}
      />
    );
  }

  if (sharedRitual) {
    return (
      <AppShell>
        <SharedRitualView
          lang={sharedRitual.lang}
          ritual={sharedRitual}
          fullScreen
          onOpenFullApp={() => {
            setSharedRitual(null);
            window.history.replaceState(null, "", import.meta.env.BASE_URL || "/");
          }}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="home-dashboard-grid">
        <section className="dashboard-intro mt-1 space-y-5 float-in">
          {/* Greeting + Couple Names Editor + Live Language Switcher + Streak */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex flex-wrap items-center gap-2">
              <p className="text-[11px] uppercase tracking-[0.22em] text-gold-300/80">
                {userName
                  ? `Hey ${userName}${partnerName ? ` & ${partnerName}` : ""}`
                  : partnerName
                    ? `For You & ${partnerName}`
                    : "Hey Couple"}{" "}
                <span className="inline-block">👋</span> ·{" "}
                {activity.hasRealActivity
                  ? "Your live bond space ❤️"
                  : "Start your first chat check ✨"}
              </p>
              <button
                type="button"
                onClick={() => {
                  setDraftUserName(userName);
                  setDraftPartnerName(partnerName);
                  setEditingNames((prev) => !prev);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-gold-500/30 bg-obsidian-900/90 px-2.5 py-1 text-[10px] font-semibold text-gold-200 hover:border-gold-400 hover:bg-gold-500/10 transition-all touch-manipulation"
              >
                <Pencil className="w-3 h-3 text-gold-400" />
                <span>{userName || partnerName ? "Edit Names" : nameUi.editBtn}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div ref={langMenuRef} className="relative">
                <button
                  type="button"
                  aria-label="Choose language"
                  aria-haspopup="menu"
                  aria-expanded={langMenuOpen}
                  onClick={() => setLangMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold-500/30 bg-obsidian-900/90 px-2.5 py-1 text-[11px] font-medium text-gold-200 hover:border-gold-400 hover:bg-gold-500/10 transition-all touch-manipulation"
                >
                  <Globe className="w-3 h-3 text-gold-400" />
                  <span>{LANG_OPTIONS.find((opt) => opt.id === lang)?.label ?? "Hinglish"}</span>
                  <ChevronDown
                    className={`w-3 h-3 text-gold-400 transition-transform ${
                      langMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {langMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Home language"
                    className="absolute right-0 mt-1.5 z-40 min-w-[128px] rounded-xl border border-gold-500/35 bg-obsidian-950/95 p-1 shadow-luxury-card backdrop-blur-md animate-fade-in"
                  >
                    {LANG_OPTIONS.map((opt) => {
                      const active = lang === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            setLang(opt.id);
                            setLangMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-left transition-colors ${
                            active
                              ? "bg-gold/15 text-gold font-semibold"
                              : "text-foreground/80 hover:bg-white/5 hover:text-gold-200"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {active && <Check className="w-3 h-3 text-gold" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1 gold-border">
                <Flame className="text-gold" size={14} />
                <span className="text-xs text-gold font-medium">
                  {activity.stats.currentStreakDays}
                </span>
              </div>
            </div>
          </div>

          {editingNames && (
            <form
              onSubmit={handleSaveNames}
              className="rounded-2xl border border-gold-500/30 bg-obsidian-900/90 p-4 shadow-luxury-card space-y-3 animate-fade-in"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-300">
                  <Users className="w-3.5 h-3.5 text-rose-400" />
                  <span>{nameUi.title}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setEditingNames(false)}
                  aria-label="Close names editor"
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    {nameUi.userLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={28}
                    value={draftUserName}
                    onChange={(e) => setDraftUserName(e.target.value)}
                    placeholder={nameUi.userPlaceholder}
                    className="w-full rounded-xl border border-gold-500/25 bg-obsidian-950/90 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-gold-400 focus:outline-none"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-medium text-muted-foreground block">
                    {nameUi.partnerLabel}
                  </span>
                  <input
                    type="text"
                    maxLength={28}
                    value={draftPartnerName}
                    onChange={(e) => setDraftPartnerName(e.target.value)}
                    placeholder={nameUi.partnerPlaceholder}
                    className="w-full rounded-xl border border-gold-500/25 bg-obsidian-950/90 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-gold-400 focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingNames(false)}
                  className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-foreground/80 hover:bg-white/10 transition-all"
                >
                  {nameUi.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-gold-500 to-gold-400 px-4 py-2 text-xs font-semibold text-obsidian-950 hover:brightness-110 transition-all touch-manipulation"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{nameUi.saveBtn}</span>
                </button>
              </div>
            </form>
          )}

          {/* Main Emotional Hero + Live Before/After Magic */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-900 via-obsidian-850 to-rose-900/35 border border-gold-500/30 p-4 sm:p-6 lg:p-8 shadow-luxury-card">
            <div className="absolute -top-14 -right-14 w-72 h-72 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 left-1/3 w-64 h-64 bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.2fr_0.9fr] gap-5 lg:gap-7 items-center">
              <div className="space-y-3.5 sm:space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-200 text-[10px] sm:text-[11px] font-semibold tracking-wide">
                  <Sparkles className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                  <span>{copy.pill}</span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl text-foreground font-semibold tracking-wide leading-tight">
                  {copy.headline}
                </h1>

                <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed max-w-xl">
                  {copy.subtext}
                </p>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => goToFeature("/decode")}
                    className="relative group/btn w-full sm:w-auto justify-center px-5 sm:px-6 py-3.5 rounded-2xl bg-gradient-to-r from-rose-400 via-gold-400 to-gold-300 text-obsidian-950 font-bold text-sm tracking-wide gold-glow hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2.5 border border-gold-200/40 touch-manipulation"
                  >
                    <Heart className="w-4 h-4 text-obsidian-950 fill-obsidian-950 shrink-0" />
                    <span>{copy.primaryCta}</span>
                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => goToFeature("/decode")}
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-3 sm:py-3.5 rounded-2xl bg-obsidian-950/75 border border-gold-500/25 text-gold-200 text-xs sm:text-sm font-medium hover:bg-gold-500/10 hover:border-gold-400/45 transition-all touch-manipulation"
                  >
                    <MessageSquareQuote className="w-4 h-4 text-gold-400 shrink-0" />
                    <span>{copy.sampleCta}</span>
                  </button>
                </div>
              </div>

              {/* Live "What DUO Reveals" Visual Magic Card */}
              <div className="rounded-2xl bg-obsidian-950/80 border border-gold-500/20 p-4 sm:p-5 space-y-3 shadow-inner">
                <div className="rounded-xl bg-obsidian-900/90 border border-white/5 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold block mb-1">
                    {copy.magicBeforeLabel}
                  </span>
                  <p className="text-xs sm:text-sm text-foreground/90 font-medium">
                    {copy.magicBeforeText}
                  </p>
                </div>

                <div className="flex justify-center">
                  <span className="px-2.5 py-0.5 rounded-full bg-gold-500/15 border border-gold-500/30 text-[10px] font-semibold text-gold-300">
                    ↓ DUO Insight
                  </span>
                </div>

                <div className="rounded-xl bg-gradient-to-br from-rose-900/40 to-obsidian-900 border border-rose-500/25 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-rose-300 font-semibold block mb-1">
                    {copy.magicAfterLabel}
                  </span>
                  <p className="text-xs sm:text-sm text-gold-100 leading-relaxed">
                    {copy.magicAfterText}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Daily Heart Check-In */}
          <div className="rounded-3xl bg-obsidian-900/85 border border-gold-500/20 p-4 sm:p-5 space-y-3.5 shadow-luxury-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-300 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                <span>{copy.checkInTitle}</span>
              </p>
              <span className="text-[11px] text-muted-foreground">1-Tap Guidance</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {CHECKIN_MOODS.map((mood) => {
                const active = mood.id === selectedMoodId;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => setSelectedMoodId(mood.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all touch-manipulation ${
                      active
                        ? "bg-gradient-to-r from-gold-500/20 to-rose-500/20 border-gold-400 text-gold-100 shadow-sm"
                        : "bg-obsidian-950/70 border-white/10 text-foreground/80 hover:border-gold-500/30"
                    }`}
                  >
                    <span>{mood.emoji}</span>
                    <span>{mood.label[lang]}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-obsidian-950/75 border border-white/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">
                {activeMood.empathy[lang]}
              </p>
              <button
                type="button"
                onClick={() => goToFeature(activeMood.targetRoute)}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gold-500/15 border border-gold-400/40 text-gold-200 text-xs font-semibold hover:bg-gold-500/25 transition-all touch-manipulation"
              >
                <span>{activeMood.cta[lang]}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Complete 4 Couple Superpowers Grid */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-1">
              {copy.suiteTitle}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {superpowers.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToFeature(item.route)}
                    className={`text-left group rounded-2xl bg-obsidian-900/85 border ${item.accent} p-4 transition-all duration-200 hover:-translate-y-0.5 hover:bg-obsidian-850 shadow-sm flex flex-col justify-between gap-3 touch-manipulation`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-8 h-8 rounded-xl border flex items-center justify-center ${item.iconColor}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/5 text-foreground/80 border border-white/10">
                          {item.badge}
                        </span>
                      </div>
                      <h2 className="text-sm font-semibold text-foreground group-hover:text-gold-200 transition-colors">
                        {item.title}
                      </h2>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>

                    <span className="text-[11px] font-semibold text-gold-300 inline-flex items-center gap-1 pt-1">
                      <span>Open</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Micro-Habit · Relationship Vitamin */}
          <DailyMicroHabitCard
            lang={lang}
            userName={userName || "You"}
            partnerName={partnerName || "Partner"}
            onCompleteHabit={(habitTitle) =>
              recordPracticeActivity("Couple Ritual Completed", habitTitle, "healed")
            }
          />

          {/* Emotional Alignment Meter */}
          <EmotionalAlignmentMeter
            lang={lang}
            hasRealActivity={activity.hasRealActivity}
            stats={activity.stats}
            onStartCheck={() => goToFeature("/decode")}
          />

          {/* Quick Stats Row + Recent Moments */}
          <QuickStatsRow
            hasRealActivity={activity.hasRealActivity}
            stats={activity.stats}
            activities={activity.activities}
            onSelectTab={(tab) => {
              if (tab === "decode") goToFeature("/decode");
              else if (tab === "rewrite") goToFeature("/rizz");
              else void navigate({ to: "/" });
            }}
          />

          {/* Shareable Couple Love DNA / Weekly Vibe Card */}
          <WeeklyVibeReport
            lang={lang}
            hasRealActivity={activity.hasRealActivity}
            unlockedVibeCards={
              activity.hasRealActivity
                ? [
                    {
                      ...COUPLE_VIBE_ARCHETYPES[
                        activity.archetypeIndex % COUPLE_VIBE_ARCHETYPES.length
                      ],
                      harmonyScore: activity.stats.score ?? 80,
                    },
                  ]
                : []
            }
            onOpenStudio={() => goToFeature("/simulator")}
          />

          {/* Shared Couple Ritual Invite Card */}
          <SharedRitualView
            lang={lang}
            ritual={{ fromName: userName, toName: partnerName }}
            onOpenFullApp={() => goToFeature("/simulator")}
            onAcceptRitual={(ritualTitle) =>
              recordPracticeActivity("Couple Ritual Accepted", ritualTitle, "healed")
            }
          />
        </section>
      </div>
    </AppShell>
  );
}
