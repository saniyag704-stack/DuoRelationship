import {
  DEFAULT_PHOTO_IDS,
  PHOTO_LIBRARY,
  SONG_LIBRARY,
  SONG_LIST,
  decodeRizzScriptKey,
  encodeRizzScriptKey,
  resolvePhotos,
  resolveSong,
  type PhotoId,
  type SongAsset,
  type SongId,
} from "./duo-assets";
import { supabase } from "@/integrations/supabase/client";
import { getShareOrigin } from "./share-origin";
import { fetchFirebaseDuoCard } from "./duo-firebase";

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

const BASE_PREFIX = (
  (typeof import.meta !== "undefined" ? import.meta.env?.BASE_URL : undefined) ?? "/"
).replace(/\/+$/, "");

export function buildStoredCardUrl(origin: string, cardId: string): string {
  const params = new URLSearchParams({ id: cardId });
  return `${getShareOrigin(origin)}${BASE_PREFIX}/view-card?${params.toString()}`;
}

export function buildShareInviteMessage(url: string): string {
  return `💛 I made a private DUO Peace Card for you ✨\nOpen it when you have a quiet minute:\n${url}`;
}

function fromBase64Url(token: string): string {
  const std = token.replace(/-/g, "+").replace(/_/g, "/");
  const pad = std.length % 4 === 0 ? "" : "=".repeat(4 - (std.length % 4));
  return `${std}${pad}`;
}

function wrapWebpChunkDataUrl(chunkFourCC: "VP8 " | "VP8L", b64url: string): string | null {
  try {
    const raw = atob(fromBase64Url(b64url));
    const chunkLen = raw.length;
    const paddedChunkLen = chunkLen + (chunkLen % 2);
    const totalLen = 20 + paddedChunkLen;
    const out = new Uint8Array(totalLen);

    // RIFF header
    out[0] = 0x52;
    out[1] = 0x49;
    out[2] = 0x46;
    out[3] = 0x46;
    const riffSize = totalLen - 8;
    out[4] = riffSize & 0xff;
    out[5] = (riffSize >> 8) & 0xff;
    out[6] = (riffSize >> 16) & 0xff;
    out[7] = (riffSize >> 24) & 0xff;

    // WEBP + VP8/VP8L chunk header
    out[8] = 0x57;
    out[9] = 0x45;
    out[10] = 0x42;
    out[11] = 0x50;
    out[12] = chunkFourCC.charCodeAt(0);
    out[13] = chunkFourCC.charCodeAt(1);
    out[14] = chunkFourCC.charCodeAt(2);
    out[15] = chunkFourCC.charCodeAt(3);
    out[16] = chunkLen & 0xff;
    out[17] = (chunkLen >> 8) & 0xff;
    out[18] = (chunkLen >> 16) & 0xff;
    out[19] = (chunkLen >> 24) & 0xff;

    for (let i = 0; i < chunkLen; i++) {
      out[20 + i] = raw.charCodeAt(i);
    }

    let binary = "";
    const step = 0x8000;
    for (let i = 0; i < out.length; i += step) {
      binary += String.fromCharCode(...out.subarray(i, i + step));
    }
    return `data:image/webp;base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

function decodePhotoTokenList(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(".")
    .map((part) => {
      if (part.startsWith("v:") && part.length > 10) {
        return wrapWebpChunkDataUrl("VP8 ", part.slice(2));
      }
      if (part.startsWith("l:") && part.length > 10) {
        return wrapWebpChunkDataUrl("VP8L", part.slice(2));
      }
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

export function decodePortablePhotosFromHash(hash: string): string[] {
  const cleanHash = hash.replace(/^#/, "");
  if (!cleanHash) return [];
  const params = new URLSearchParams(cleanHash);
  return decodePhotoTokenList(params.get("p"));
}

export async function fetchStoredCard(cardId: string): Promise<DuoCardPayload> {
  try {
    return await fetchFirebaseDuoCard(cardId);
  } catch (firebaseErr) {
    console.warn("Firebase card lookup skipped/failed, checking backup store", firebaseErr);
  }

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

/** Builds a compact, shareable DUO Card URL carrying user gallery photos & chosen song. */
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
  params.set("c", "1");

  const songIndex = Math.max(
    0,
    SONG_LIST.findIndex((s) => s.id === opts.songId),
  );
  params.set("s", String(songIndex));

  const scriptCode = encodeRizzScriptKey(opts.message);
  if (scriptCode) {
    params.set("k", scriptCode);
  } else {
    params.set("msg", opts.message);
  }

  params.set("e", opts.expiresAt.toString(36));

  if (opts.photoIds && opts.photoIds.length > 0) {
    params.set("photos", opts.photoIds.join(","));
  }
  if (opts.customAudioName?.trim()) {
    params.set("an", opts.customAudioName.trim());
  }

  const joinedTokens =
    opts.photoTokens && opts.photoTokens.length > 0 ? opts.photoTokens.join(".") : "";

  if (joinedTokens && joinedTokens.length <= 2800) {
    // Keep photo data in the query string before trailing `e=` so WhatsApp/Instagram/redirects never strip `#p=`
    params.delete("e");
    params.set("p", joinedTokens);
    params.set("e", opts.expiresAt.toString(36));
    return `${getShareOrigin(opts.origin)}${BASE_PREFIX}/?${params.toString()}`;
  }

  const base = `${getShareOrigin(opts.origin)}${BASE_PREFIX}/?${params.toString()}`;
  if (joinedTokens) {
    return `${base}#p=${joinedTokens}`;
  }
  return base;
}

/** Never throws — decodes compact (`?c=1&s=...&k=...#p=...`) and legacy (`?view=card&song=...`) links. */
export function decodeCardFromSearch(search: string, hash?: string): DuoCardPayload {
  const p = new URLSearchParams(search);
  const rawMsg = p.get("msg");
  const scriptMsg = decodeRizzScriptKey(p.get("k"));
  const message =
    rawMsg && rawMsg.trim() ? rawMsg : scriptMsg && scriptMsg.trim() ? scriptMsg : FALLBACK_MESSAGE;

  const songIdxRaw = p.get("s");
  const idx = songIdxRaw !== null ? Number(songIdxRaw) : -1;
  const compactSong =
    Number.isInteger(idx) && idx >= 0 && idx < SONG_LIST.length ? SONG_LIST[idx] : null;
  const song = compactSong ?? resolveSong(p.get("song"));
  const customTrackName = p.get("an")?.trim() || null;

  const rawHash =
    hash ??
    (typeof window !== "undefined"
      ? window.location.hash ||
        (window.location.href.includes("#")
          ? `#${window.location.href.split("#").slice(1).join("#")}`
          : "")
      : "");
  const queryImages = decodePhotoTokenList(p.get("p"));
  const hashImages = queryImages.length ? queryImages : decodePortablePhotosFromHash(rawHash);

  const photoIds = (p.get("photos") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is PhotoId => s in PHOTO_LIBRARY);

  const compactExp = p.get("e") ? parseInt(p.get("e")!, 36) : NaN;
  const legacyExp = Number(p.get("exp"));
  const parsedExp = Number.isFinite(compactExp) ? compactExp : legacyExp;
  const expiresAt =
    Number.isFinite(parsedExp) && parsedExp > Date.now() ? parsedExp : Date.now() + 7 * 86400000;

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
  return (
    p.get("c") === "1" ||
    p.get("view") === "card" ||
    p.get("card") === "true" ||
    Boolean(p.get("id"))
  );
}

export { SONG_LIBRARY };
