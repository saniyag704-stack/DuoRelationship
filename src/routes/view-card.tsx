import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PartnerView, type Track } from "@/components/duo-card";
import { fetchStoredCard, type DuoCardPayload } from "@/lib/duo-link";

export const Route = createFileRoute("/view-card")({
  validateSearch: (search: Record<string, unknown>): { id?: string } => ({
    id: typeof search.id === "string" ? search.id : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Your Private DUO Card" },
      { name: "description", content: "Open a private digital peace offering made for you." },
      { property: "og:title", content: "A Peace Offering — DUO" },
      { property: "og:description", content: "Tap to unlock your private DUO Card." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ViewCardPage,
});

function ViewCardPage() {
  const navigate = useNavigate();
  const { id } = Route.useSearch();
  const [card, setCard] = useState<DuoCardPayload | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!id) {
      setFailed(true);
      return;
    }
    setFailed(false);
    fetchStoredCard(id)
      .then(setCard)
      .catch(() => setFailed(true));
  }, [id]);

  if (failed) {
    return (
      <main className="min-h-screen bg-background grid place-items-center px-6 text-center">
        <div>
          <p className="text-gold text-xs uppercase tracking-[0.25em]">Private DUO Card</p>
          <h1 className="mt-3 text-xl font-display font-light">
            This card is unavailable or has expired.
          </h1>
          <button
            onClick={() => navigate({ to: "/" })}
            className="mt-6 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            Return to DUO
          </button>
        </div>
      </main>
    );
  }

  if (!card)
    return (
      <div className="min-h-screen bg-background grid place-items-center">
        <div className="h-10 w-10 rounded-full border-2 border-gold/20 border-t-gold animate-spin" />
      </div>
    );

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
      onClose={() => navigate({ to: "/" })}
    />
  );
}
