/**
 * Central asset dictionary. Every shareable song / photo has a stable string id
 * so a DUO Card link can be rebuilt identically on any device.
 */

export type SongId = "lofi" | "golden_hour" | "midnight";

export type SongAsset = {
  id: SongId;
  name: string;
  mood: string;
  emoji: string;
  /** Streamable, CORS-friendly audio. Falls back to the synth pad if unreachable. */
  url: string;
  /** Ambient synth chord used when the stream cannot load. */
  freqs: [number, number, number];
};

const ASSET_BASE = (
  (typeof import.meta !== "undefined" ? import.meta.env?.BASE_URL : undefined) ?? "/"
).replace(/\/+$/, "");

export const SONG_LIBRARY: Record<SongId, SongAsset> = {
  lofi: {
    id: "lofi",
    name: "Lo-Fi Bliss",
    mood: "chill · warm",
    emoji: "🌙",
    url: `${ASSET_BASE}/audio/lofi-bliss.wav`,
    freqs: [220, 261.63, 329.63],
  },
  golden_hour: {
    id: "golden_hour",
    name: "Golden Hour",
    mood: "romantic · soft",
    emoji: "🌅",
    url: `${ASSET_BASE}/audio/golden-hour.wav`,
    freqs: [261.63, 329.63, 392.0],
  },
  midnight: {
    id: "midnight",
    name: "Midnight Serenade",
    mood: "deep · calm",
    emoji: "🎻",
    url: `${ASSET_BASE}/audio/midnight-serenade.wav`,
    freqs: [174.61, 220.0, 293.66],
  },
};

export const SONG_LIST: SongAsset[] = [
  SONG_LIBRARY.lofi,
  SONG_LIBRARY.golden_hour,
  SONG_LIBRARY.midnight,
];

/** Custom uploads can't travel in a URL — they map to this preset for the recipient. */
export const CUSTOM_UPLOAD_FALLBACK_SONG: SongId = "golden_hour";

export function resolveSong(id: string | null | undefined): SongAsset {
  if (id && id in SONG_LIBRARY) return SONG_LIBRARY[id as SongId];
  return SONG_LIBRARY.lofi;
}

export type PhotoId = "photo_1" | "photo_2" | "photo_3" | "photo_4" | "photo_5" | "photo_6";

export const PHOTO_LIBRARY: Record<PhotoId, string> = {
  photo_1:
    "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=60",
  photo_2:
    "https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=800&q=60",
  photo_3:
    "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=800&q=60",
  photo_4:
    "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=60",
  photo_5:
    "https://images.unsplash.com/photo-1494774157365-9e04c6720e47?auto=format&fit=crop&w=800&q=60",
  photo_6:
    "https://images.unsplash.com/photo-1522098543979-ffc7f79a56c4?auto=format&fit=crop&w=800&q=60",
};

export const PHOTO_IDS: PhotoId[] = [
  "photo_1",
  "photo_2",
  "photo_3",
  "photo_4",
  "photo_5",
  "photo_6",
];

export const DEFAULT_PHOTO_IDS: PhotoId[] = ["photo_1", "photo_2", "photo_3"];

export type DuoGalleryMedia = { url: string; type: "image" | "video" };

/** Keep every uploaded image in the photo carousel; videos are shown separately. */
export function splitDuoGalleryMedia(items: DuoGalleryMedia[]): {
  imageUrls: string[];
  video: DuoGalleryMedia | null;
} {
  return {
    imageUrls: items.filter((item) => item.type === "image").map((item) => item.url),
    video: items.find((item) => item.type === "video") ?? null,
  };
}

export function resolvePhotos(ids: string[] | null | undefined): string[] {
  const valid = (ids ?? []).filter((id): id is PhotoId => id in PHOTO_LIBRARY);
  const use = valid.length ? valid : DEFAULT_PHOTO_IDS;
  return use.map((id) => PHOTO_LIBRARY[id]);
}

export type RizzStyleKey = "cute" | "mature" | "dramatic";
export type RizzIntensityKey = "mild" | "deep";

export const RIZZ_SCRIPTS: Record<RizzIntensityKey, Record<RizzStyleKey, string>> = {
  mild: {
    cute: "okayyy my bad fr — i saw the text, got distracted, and left you on read like a whole villain. not the vibe. i'm sorry. lmk when you're free, i owe you a proper reply and maybe a snack 🤍",
    mature:
      "Hey — I want to acknowledge I dropped the ball on getting back to you. It wasn't intentional, but I know it still felt dismissive. I'm sorry. I value our conversations and I'll be more present.",
    dramatic:
      "I have committed a crime against communication itself. Left on read? By me? Unforgivable. I am writing this from the pit of my shame spiral. Please accept my apology and this dramatic reenactment of my regret.",
  },
  deep: {
    cute: "hey. i've been sitting with everything and i really don't want to lose what we have over the version of me that showed up. i messed up, and it wasn't small. i'm sorry — like actually sorry. when you're ready, i'd love to hear you out, no defense, just listening.",
    mature:
      "I've had time to reflect, and I want to own this clearly: I hurt you, and the reasons behind it don't undo the impact. I'm truly sorry. I don't expect this to fix things — I just want you to know I see it, I'm working on it, and I'm here when you're ready to talk.",
    dramatic:
      "I have replayed every second on loop and every single time, I was still wrong. This isn't a small oops — this is a full character arc realization. I'm sorry. Deeply, cinematically, on-my-knees sorry. Whatever it takes to make this right, I'm doing it.",
  },
};

export const RIZZ_SCRIPT_CODES: Record<string, string> = {
  mc: RIZZ_SCRIPTS.mild.cute,
  mm: RIZZ_SCRIPTS.mild.mature,
  md: RIZZ_SCRIPTS.mild.dramatic,
  dc: RIZZ_SCRIPTS.deep.cute,
  dm: RIZZ_SCRIPTS.deep.mature,
  dd: RIZZ_SCRIPTS.deep.dramatic,
};

export function encodeRizzScriptKey(message: string): string | null {
  const normalized = message.trim();
  for (const [code, text] of Object.entries(RIZZ_SCRIPT_CODES)) {
    if (text === normalized) return code;
  }
  return null;
}

export function decodeRizzScriptKey(code: string | null | undefined): string | null {
  if (!code) return null;
  return RIZZ_SCRIPT_CODES[code] ?? null;
}
