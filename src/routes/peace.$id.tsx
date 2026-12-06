import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PartnerView, type Track } from "@/components/duo-card";
import { decodeCardFromSearch, fetchStoredCard, type DuoCardPayload } from "@/lib/duo-link";

export const Route = createFileRoute("/peace/$id")({
  head: () => ({
    meta: [
      { title: "A Peace Offering — DUO" },
      { name: "description", content: "Someone made a private digital peace offering for you." },
      { property: "og:title", content: "A Peace Offering — DUO" },
      { property: "og:description", content: "Tap to unlock your private DUO Card." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PeacePage,
});

function PeacePage() {
  const navigate = useNavigate();
  const { id } = Route.useParams();
  const [card, setCard] = useState<DuoCardPayload | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    fetchStoredCard(id)
      .then(setCard)
      .catch(() => setCard(decodeCardFromSearch(window.location.search)));
  }, [id]);

  if (!card) return <div className="min-h-screen bg-[#0B0B0B]" />;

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
