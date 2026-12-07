import {
  DEFAULT_PHOTO_IDS,
  PHOTO_LIBRARY,
  SONG_LIBRARY,
  resolvePhotos,
  resolveSong,
  type PhotoId,
  type SongAsset,
  type SongId,
} from "./duo-assets";
import { supabase } from "@/integrations/supabase/client";
import { getShareOrigin } from "./share-origin";

export type DuoMediaType = "image" | "video";

export type DuoCardPayload = {
  message: string;
  expiresAt: number;
  /** Resolved, cross-device image URLs. */
  images: string[];
  photoIds: PhotoId[];
  song: SongAsset;
  songId: SongId;
  mediaUrl?: string | null;
  mediaType?: DuoMediaType | null;
  audioUrl?: string | null;
  trackName?: string | null;
};

export const FALLBACK_MESSAGE =
  "hey. i've been sitting with everything and i really don't want to lose what we have. i messed up, and it wasn't small. i'm sorry — like actually sorry. whenever you're ready, i'm here, just listening. 💛";

export const FALLBACK_MEMORIES = resolvePhotos(DEFAULT_PHOTO_IDS);

/** Only links that survive a trip to another device. */
export function isShareableUrl(url: string | null | undefined): url is string {
  return !!url && /^https?:\/\//i.test(url);
}

const BASE_PREFIX = (import.meta.env.BASE_URL ?? "/").replace(/\/+$/, "");

export function buildStoredCardUrl(origin: string, cardId: string): string {
  const params = new URLSearchParams({ id: cardId });
  return `${getShareOrigin(origin)}${BASE_PREFIX}/view-card?${params.toString()}`;
}

export async function fetchStoredCard(cardId: string): Promise<DuoCardPayload> {
  const { data, error } = await supabase
    .from("duo_cards")
    .select(
      "message, expires_at, image_urls, preset_key, media_url, media_type, audio_url, audio_name",
    )
    .eq("id", cardId)
    .gt("expires_at", new Date().toISOString())
    .single();

  if (error || !data) throw new Error("This DUO Card is unavailable or has expired");
  const song = resolveSong(data.preset_key);
  const mediaType =
    data.media_type === "image" || data.media_type === "video" ? data.media_type : null;

  return {
    message: data.message,
    expiresAt: new Date(data.expires_at).getTime(),
    images: data.image_urls.length ? data.image_urls : FALLBACK_MEMORIES,
    photoIds: DEFAULT_PHOTO_IDS,
    song,
    songId: song.id,
    mediaUrl: data.media_url,
    mediaType,
    audioUrl: data.audio_url,
    trackName: data.audio_name,
  };
}

/** Builds the deterministic, self-contained share URL. */
export function buildCardUrl(opts: {
  origin: string;
  songId: SongId;
  photoIds: PhotoId[];
  message: string;
  expiresAt: number;
}): string {
  const params = new URLSearchParams();
  params.set("view", "card");
  params.set("song", opts.songId);
  params.set("photos", (opts.photoIds.length ? opts.photoIds : DEFAULT_PHOTO_IDS).join(","));
  params.set("msg", opts.message);
  params.set("exp", String(opts.expiresAt));
  return `${getShareOrigin(opts.origin)}${BASE_PREFIX}/?${params.toString()}`;
}

/** Never throws — always returns a renderable card, URL params take priority. */
export function decodeCardFromSearch(search: string): DuoCardPayload {
  const p = new URLSearchParams(search);
  const rawMsg = p.get("msg");
  const message = rawMsg && rawMsg.trim() ? rawMsg : FALLBACK_MESSAGE;

  const songId = (p.get("song") ?? "") as SongId;
  const song = resolveSong(songId);

  const photoIds = (p.get("photos") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is PhotoId => s in PHOTO_LIBRARY);

  const expRaw = Number(p.get("exp"));
  const expiresAt =
    Number.isFinite(expRaw) && expRaw > Date.now() ? expRaw : Date.now() + 7 * 86400000;

  const ids = photoIds.length ? photoIds : DEFAULT_PHOTO_IDS;

  console.info("[DUO] shared card params", { songId: song.id, photoIds: ids });

  return {
    message,
    expiresAt,
    images: resolvePhotos(ids),
    photoIds: ids,
    song,
    songId: song.id,
    mediaUrl: null,
    mediaType: null,
    audioUrl: null,
    trackName: null,
  };
}

/** True when the current URL is a shared DUO card. */
export function isCardLink(search: string): boolean {
  const p = new URLSearchParams(search);
  return p.get("view") === "card" || p.get("card") === "true";
}

export { SONG_LIBRARY };
