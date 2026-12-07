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

export const SONG_LIBRARY: Record<SongId, SongAsset> = {
  lofi: {
    id: "lofi",
    name: "Lo-Fi Bliss",
    mood: "chill · warm",
    emoji: "🌙",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    freqs: [220, 261.63, 329.63],
  },
  golden_hour: {
    id: "golden_hour",
    name: "Golden Hour",
    mood: "romantic · soft",
    emoji: "🌅",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
    freqs: [261.63, 329.63, 392.0],
  },
  midnight: {
    id: "midnight",
    name: "Midnight Serenade",
    mood: "deep · calm",
    emoji: "🎻",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3",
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
