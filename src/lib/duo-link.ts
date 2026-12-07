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

function fromBase64Url(token: string): string {
  const std = token.replace(/-/g, "+").replace(/_/g, "/");
  const pad = std.length % 4 === 0 ? "" : "=".repeat(4 - (std.length % 4));
  return `${std}${pad}`;
}

export function decodePortablePhotosFromHash(hash: string): string[] {
  const cleanHash = hash.replace(/^#/, "");
  if (!cleanHash) return [];
  const params = new URLSearchParams(cleanHash);
  const raw = params.get("p");
  if (!raw) return [];

  return raw
    .split(".")
    .map((part) => {
      if (part.startsWith("w:") && part.length > 10) {
        return `data:image/webp;base64,${fromBase64Url(part.slice(2))}`;
      }
      if (part.startsWith("j:") && part.length > 10) {
        return `data:image/jpeg;base64,${fromBase64Url(part.slice(2))}`;
      }
      return null;
    })
    .filter((url): url is string => Boolean(url));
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
    images: data.image_urls,
    photoIds: DEFAULT_PHOTO_IDS,
    song,
    songId: song.id,
    mediaUrl: data.media_url,
    mediaType,
    audioUrl: data.audio_url,
    trackName: data.audio_name,
  };
}

/** Builds the deterministic, self-contained share URL including compressed user gallery photos. */
export function buildCardUrl(opts: {
  origin: string;
  songId: SongId;
  photoIds?: PhotoId[];
  photoTokens?: string[];
  customAudioName?: string | null;
  message: string;
  expiresAt: number;
}): string {
  const params = new URLSearchParams();
  params.set("view", "card");
  params.set("song", opts.songId);
  if (opts.photoIds && opts.photoIds.length > 0) {
    params.set("photos", opts.photoIds.join(","));
  }
  if (opts.customAudioName?.trim()) {
    params.set("an", opts.customAudioName.trim());
  }
  params.set("msg", opts.message);
  params.set("exp", String(opts.expiresAt));

  const base = `${getShareOrigin(opts.origin)}${BASE_PREFIX}/?${params.toString()}`;
  if (opts.photoTokens && opts.photoTokens.length > 0) {
    return `${base}#p=${opts.photoTokens.join(".")}`;
  }
  return base;
}

/** Never throws — always returns a renderable card, prioritizing user gallery photos from URL hash. */
export function decodeCardFromSearch(search: string, hash?: string): DuoCardPayload {
  const p = new URLSearchParams(search);
  const rawMsg = p.get("msg");
  const message = rawMsg && rawMsg.trim() ? rawMsg : FALLBACK_MESSAGE;

  const songId = (p.get("song") ?? "") as SongId;
  const song = resolveSong(songId);
  const customTrackName = p.get("an")?.trim() || null;

  const rawHash = hash ?? (typeof window !== "undefined" ? window.location.hash : "");
  const hashImages = decodePortablePhotosFromHash(rawHash);

  const photoIds = (p.get("photos") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is PhotoId => s in PHOTO_LIBRARY);

  const expRaw = Number(p.get("exp"));
  const expiresAt =
    Number.isFinite(expRaw) && expRaw > Date.now() ? expRaw : Date.now() + 7 * 86400000;

  const images = hashImages.length
    ? hashImages
    : photoIds.length
      ? photoIds.map((id) => PHOTO_LIBRARY[id])
      : [];

  return {
    message,
    expiresAt,
    images,
    photoIds,
    song: customTrackName ? { ...song, name: `${customTrackName} · ${song.name}` } : song,
    songId: song.id,
    mediaUrl: null,
    mediaType: null,
    audioUrl: null,
    trackName: customTrackName,
  };
}

/** True when the current URL is a shared DUO card. */
export function isCardLink(search: string): boolean {
  const p = new URLSearchParams(search);
  return p.get("view") === "card" || p.get("card") === "true";
}

export { SONG_LIBRARY };
