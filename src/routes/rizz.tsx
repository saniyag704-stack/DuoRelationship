import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { DuoCard } from "@/components/duo-card";
import { recordPracticeActivity } from "@/lib/duo-activity";
import { RIZZ_SCRIPTS, type RizzIntensityKey, type RizzStyleKey } from "@/lib/duo-assets";
import { buildShareInviteMessage } from "@/lib/duo-link";

const GhostIcon = ({ size = 20, className, ...props }: { size?: number; className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M12 2a8 8 0 0 0-8 8v12l2.5-2 2.5 2 3-2 3 2V10a8 8 0 0 0-3-8Z" />
    <path d="M9 10h.01" />
    <path d="M15 10h.01" />
  </svg>
);

type StyleKey = RizzStyleKey;
type IntensityKey = RizzIntensityKey;

export const Route = createFileRoute("/rizz")({
  head: () => ({
    meta: [
      { title: "Apology Rizz — DUO" },
      {
        name: "description",
        content:
          "Find the right tone, write a thoughtful apology, and create a private DUO peace offering.",
      },
      { property: "og:title", content: "Apology Rizz — DUO" },
      {
        property: "og:description",
        content: "Choose your tone, craft an apology, and share a private peace offering.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (
    search: Record<string, unknown>,
  ): { style?: StyleKey; intensity?: IntensityKey } => ({
    style: ["cute", "mature", "dramatic"].includes(String(search["style"]))
      ? (search["style"] as StyleKey)
      : undefined,
    intensity: ["mild", "deep"].includes(String(search["intensity"]))
      ? (search["intensity"] as IntensityKey)
      : undefined,
  }),
  component: Rizz,
});

const styleTabs: { key: StyleKey; label: string; emoji: string }[] = [
  { key: "cute", label: "Cute/Gen-Z", emoji: "✨" },
  { key: "mature", label: "Mature", emoji: "💼" },
  { key: "dramatic", label: "Dramatic", emoji: "🎭" },
];

const intensities: { key: IntensityKey; label: string; emoji: string; hint: string }[] = [
  {
    key: "mild",
    label: "Mild Conflict",
    emoji: "⚡",
    hint: "late replies, small misunderstandings",
  },
  {
    key: "deep",
    label: "Deep Conflict",
    emoji: "🚨",
    hint: "major fights, forgot important dates",
  },
];

const scripts = RIZZ_SCRIPTS;

function Rizz() {
  const search = Route.useSearch();
  const [style, setStyle] = useState<StyleKey>(search.style ?? "cute");
  const [intensity, setIntensity] = useState<IntensityKey>(search.intensity ?? "mild");
  const [duoLink, setDuoLink] = useState<string>("");
  const currentText = scripts[intensity][style];
  const currentStyle = styleTabs.find((t) => t.key === style)!;

  const handleShare = async (platform: string, urlBuilder: (payload: string) => string) => {
    const payload = duoLink ? buildShareInviteMessage(duoLink) : currentText;
    const copyValue = duoLink ? (platform === "WhatsApp" ? duoLink : payload) : currentText;
    try {
      await navigator.clipboard.writeText(copyValue);
      recordPracticeActivity(
        duoLink ? "DUO Peace Card Shared" : "Apology Script Softened",
        currentText,
        "rewrite",
      );
      if (platform === "WhatsApp") {
        const waUrl = urlBuilder(payload);
        if (waUrl.length <= 7600) {
          toast.success(
            duoLink
              ? "DUO Card link copied! Opening WhatsApp..."
              : "Script copied! Opening WhatsApp...",
          );
          window.open(waUrl, "_blank", "noopener,noreferrer");
        } else {
          toast.success("Card link copied! Paste it directly in WhatsApp chat.");
          window.open("https://api.whatsapp.com/send", "_blank", "noopener,noreferrer");
        }
        return;
      }
      toast.success(
        duoLink
          ? `DUO Card link copied! Opening ${platform}...`
          : `Script copied! Opening ${platform}...`,
      );
      window.open(urlBuilder(payload), "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Copy failed");
      const targetUrl =
        platform === "WhatsApp" && urlBuilder(payload).length > 7600
          ? "https://api.whatsapp.com/send"
          : urlBuilder(payload);
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <AppShell>
      <div className="mt-2">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Screen 04</p>
        <h1 className="mt-1 text-xl leading-tight font-display font-light tracking-wide sm:text-2xl">
          APOLOGY RIZZ
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          The right words. The right tone. Zero cringe.
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-1 p-1 rounded-full card-surface">
        {styleTabs.map((t) => {
          const isActive = t.key === style;
          return (
            <button
              key={t.key}
              onClick={() => setStyle(t.key)}
              className="min-w-0 py-2.5 px-1 rounded-full text-[11px] sm:text-xs font-medium transition-all"
              style={{
                backgroundColor: isActive ? "#F1E5AC" : "transparent",
                color: isActive ? "#0B0B0B" : "#A0A0A0",
              }}
            >
              <span className="mr-1">{t.emoji}</span>
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-2 pl-1">
          Fight Intensity
        </p>
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-2xl"
          style={{
            border: "1px solid rgba(241,229,172,0.2)",
            background: "rgba(255,255,255,0.02)",
          }}
        >
          {intensities.map((it) => {
            const isActive = it.key === intensity;
            return (
              <button
                key={it.key}
                onClick={() => setIntensity(it.key)}
                className="min-w-0 py-3 px-2 rounded-xl text-left transition-all"
                style={{
                  background: isActive
                    ? "linear-gradient(180deg, rgba(241,229,172,0.15), rgba(241,229,172,0.04))"
                    : "transparent",
                  border: isActive ? "1px solid rgba(241,229,172,0.5)" : "1px solid transparent",
                  boxShadow: isActive ? "0 8px 24px -12px rgba(241,229,172,0.4)" : undefined,
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span>{it.emoji}</span>
                  <span
                    className="text-xs font-medium"
                    style={{ color: isActive ? "#F1E5AC" : "#EDEDED" }}
                  >
                    {it.label}
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1 leading-tight">{it.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div
        key={`${style}-${intensity}`}
        className="mt-6 p-6 rounded-2xl relative animate-fade-in"
        style={{
          border: "1px solid rgba(241,229,172,0.4)",
          background: "linear-gradient(180deg, rgba(241,229,172,0.06), rgba(241,229,172,0.01))",
          boxShadow: "0 20px 60px -30px rgba(241,229,172,0.4)",
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold">
            {currentStyle.emoji} {currentStyle.label}
          </p>
          <span className="text-[10px] text-muted-foreground">
            {intensities.find((i) => i.key === intensity)!.emoji}{" "}
            {intensity === "mild" ? "Mild" : "Deep"}
          </span>
        </div>
        <p className="text-[15px] leading-relaxed text-foreground/95">"{currentText}"</p>
      </div>

      <DuoCard message={currentText} onLinkReady={setDuoLink} />

      <div className="mt-6">
        <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground mb-3 text-center">
          {duoLink ? "Share DUO Card Link Via" : "Share Via"}
        </p>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() =>
              handleShare(
                "WhatsApp",
                (payload) => `https://api.whatsapp.com/send?text=${encodeURIComponent(payload)}`,
              )
            }
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl active:scale-[0.96] transition-transform"
            style={{
              border: "1px solid rgba(241,229,172,0.4)",
              background: "linear-gradient(180deg, rgba(241,229,172,0.06), rgba(241,229,172,0.01))",
              boxShadow: "0 8px 24px -16px rgba(241,229,172,0.4)",
            }}
          >
            <MessageCircle size={20} className="text-gold" />
            <span className="text-[11px] text-gold font-medium tracking-wide">WhatsApp</span>
          </button>

          <button
            onClick={() => handleShare("Instagram", () => "https://instagram.com/direct/inbox/")}
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl active:scale-[0.96] transition-transform"
            style={{
              border: "1px solid rgba(241,229,172,0.4)",
              background: "linear-gradient(180deg, rgba(241,229,172,0.06), rgba(241,229,172,0.01))",
              boxShadow: "0 8px 24px -16px rgba(241,229,172,0.4)",
            }}
          >
            <Camera size={20} className="text-gold" />
            <span className="text-[11px] text-gold font-medium tracking-wide">Instagram</span>
          </button>

          <button
            onClick={() => handleShare("Snapchat", () => "https://www.snapchat.com")}
            className="flex flex-col items-center justify-center gap-2 py-4 rounded-2xl active:scale-[0.96] transition-transform"
            style={{
              border: "1px solid rgba(241,229,172,0.4)",
              background: "linear-gradient(180deg, rgba(241,229,172,0.06), rgba(241,229,172,0.01))",
              boxShadow: "0 8px 24px -16px rgba(241,229,172,0.4)",
            }}
          >
            <GhostIcon size={20} className="text-gold" />
            <span className="text-[11px] text-gold font-medium tracking-wide">Snapchat</span>
          </button>
        </div>
      </div>

      <p className="text-center text-[11px] text-muted-foreground mt-4">
        Pro tip: send it, then put your phone down for 10 minutes.
      </p>
    </AppShell>
  );
}
