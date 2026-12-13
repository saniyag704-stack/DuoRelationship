import { resolveSong, type SongId } from "./duo-assets";
import type { DuoCardPayload, DuoMediaType } from "./duo-link";
import { compressImage, fileToDataUrl } from "./duo-upload";

const FIREBASE_PROJECT_ID =
  (typeof import.meta !== "undefined" ? import.meta.env?.VITE_FIREBASE_PROJECT_ID : undefined) ||
  "ai-code-eb519";
const FIREBASE_API_KEY =
  (typeof import.meta !== "undefined" ? import.meta.env?.VITE_FIREBASE_API_KEY : undefined) ||
  "AIzaSyA3nJIWy3n7RD6m6s2VbD8wspHTx5Pjch0";

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents`;
// Keep every request <= 240KB so mobile connections never hit upload write timeouts
const RAW_CHUNK_BYTES = 120_000;
const MAX_PHOTO_DATA_URL_CHARS = 180_000;
const MAX_AUDIO_CHUNKS = 120;
const MAX_VIDEO_CHUNKS = 90;
const REQUEST_TIMEOUT_MS = 25_000;

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { timestampValue: string };

type FirestoreDoc = {
  fields?: Record<string, FirestoreValue>;
};

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function inferAudioMime(file: File): string {
  if (file.type && file.type.startsWith("audio/")) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "mp3":
      return "audio/mpeg";
    case "wav":
      return "audio/wav";
    case "m4a":
    case "aac":
      return "audio/mp4";
    case "ogg":
    case "opus":
      return "audio/ogg";
    case "flac":
      return "audio/flac";
    case "webm":
      return "audio/webm";
    default:
      return "audio/mpeg";
  }
}

function inferVideoMime(file: File): string {
  if (file.type && file.type.startsWith("video/")) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "webm" ? "video/webm" : "video/mp4";
}

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;
  try {
    return await fetch(url, controller ? { ...init, signal: controller.signal } : init);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function createFirestoreDoc(
  collectionPath: string,
  documentId: string,
  fields: Record<string, FirestoreValue>,
): Promise<void> {
  const url = `${FIRESTORE_BASE}/${collectionPath}?documentId=${encodeURIComponent(documentId)}&key=${encodeURIComponent(FIREBASE_API_KEY)}`;
  const body = JSON.stringify({ fields });

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      // 409 ALREADY_EXISTS means a previous attempt's write landed on the server before timeout
      if (res.ok || res.status === 409) return;

      const errText = await res.text().catch(() => "");
      lastError = new Error(`Firestore write failed (${res.status}): ${errText.slice(0, 200)}`);
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        throw lastError;
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
    }
  }
  throw lastError ?? new Error("Firestore write failed");
}

async function getFirestoreDoc(docPath: string): Promise<FirestoreDoc> {
  const url = `${FIRESTORE_BASE}/${docPath}?key=${encodeURIComponent(FIREBASE_API_KEY)}`;
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetchWithTimeout(url);
      if (res.ok) return (await res.json()) as FirestoreDoc;
      lastError = new Error(`Firestore read failed (${res.status})`);
      if (res.status === 404 || res.status === 403) throw lastError;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError ?? new Error("Firestore read failed");
}

function getString(doc: FirestoreDoc, key: string): string {
  const v = doc.fields?.[key];
  return v && "stringValue" in v ? v.stringValue : "";
}

function getInt(doc: FirestoreDoc, key: string): number {
  const v = doc.fields?.[key];
  if (!v) return 0;
  if ("integerValue" in v) return Number(v.integerValue) || 0;
  return 0;
}

async function loadImageFallback(file: File): Promise<{
  image: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        image: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close?.(),
      };
    } catch {
      /* fallback to img element */
    }
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = objectUrl;
    });
    return {
      image: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

async function encodeImageForFirestore(file: File): Promise<string> {
  const compressed = await compressImage(file);
  const firstUrl = await fileToDataUrl(compressed);
  if (firstUrl.length <= MAX_PHOTO_DATA_URL_CHARS) return firstUrl;

  const source = await loadImageFallback(compressed);
  try {
    for (const [edge, quality] of [
      [1080, 0.76],
      [860, 0.68],
      [680, 0.58],
      [520, 0.48],
      [400, 0.38],
    ] as const) {
      const scale = Math.min(1, edge / Math.max(source.width, source.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(source.width * scale));
      canvas.height = Math.max(1, Math.round(source.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) break;
      ctx.fillStyle = "#0B0B0B";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      if (dataUrl.length <= MAX_PHOTO_DATA_URL_CHARS) return dataUrl;
    }
  } finally {
    source.cleanup();
  }
  return firstUrl;
}

async function writeChunkList(
  cardId: string,
  prefix: "p" | "a" | "v",
  items: string[],
  expiresAtIso: string,
  onStep?: (done: number, total: number) => void,
): Promise<void> {
  const CONCURRENCY = 2;
  let completed = 0;
  for (let start = 0; start < items.length; start += CONCURRENCY) {
    const slice = items.slice(start, start + CONCURRENCY);
    await Promise.all(
      slice.map(async (data, idx) => {
        await createFirestoreDoc(`duo_cards/${cardId}/chunks`, `${prefix}${start + idx}`, {
          data: { stringValue: data },
          expiresAtTs: { timestampValue: expiresAtIso },
        });
        completed++;
        onStep?.(completed, items.length);
      }),
    );
  }
}

export async function saveFirebaseDuoCard(opts: {
  cardId: string;
  message: string;
  expiresAt: number;
  presetKey: SongId;
  imageFiles: File[];
  audioFile: File | null;
  audioName: string | null;
  videoFile: File | null;
  onProgress?: (status: string) => void;
}): Promise<{
  imageUrls: string[];
  audioUrl: string | null;
  videoUrl: string | null;
  audioTooLarge: boolean;
}> {
  const expiresAtIso = new Date(opts.expiresAt).toISOString();

  // 1. Compress & upload selected gallery photos
  const imageFiles = opts.imageFiles.slice(0, 6);
  const photoDataUrls = await Promise.all(imageFiles.map((f) => encodeImageForFirestore(f)));
  if (photoDataUrls.length > 0) {
    await writeChunkList(opts.cardId, "p", photoDataUrls, expiresAtIso, (done, total) =>
      opts.onProgress?.(`Uploading your photos (${done}/${total})...`),
    );
  }

  // 2. Chunk & upload custom audio file (up to ~14.4 MB)
  let audioChunks: string[] = [];
  let audioMime = "";
  let audioUrl: string | null = null;
  let audioTooLarge = false;

  if (opts.audioFile) {
    if (opts.audioFile.size > MAX_AUDIO_CHUNKS * RAW_CHUNK_BYTES) {
      audioTooLarge = true;
    } else {
      const buf = new Uint8Array(await opts.audioFile.arrayBuffer());
      audioMime = inferAudioMime(opts.audioFile);
      const totalChunks = Math.ceil(buf.length / RAW_CHUNK_BYTES);
      audioChunks = Array.from({ length: totalChunks }, (_, idx) =>
        uint8ToBase64(buf.subarray(idx * RAW_CHUNK_BYTES, (idx + 1) * RAW_CHUNK_BYTES)),
      );
      await writeChunkList(opts.cardId, "a", audioChunks, expiresAtIso, (done, total) =>
        opts.onProgress?.(`Uploading your chosen song (${done}/${total})...`),
      );
      audioUrl = URL.createObjectURL(new Blob([buf], { type: audioMime }));
    }
  }

  // 3. Optional gallery video chunk upload (up to ~10.8 MB)
  let videoChunks: string[] = [];
  let videoMime = "";
  let videoUrl: string | null = null;

  if (opts.videoFile && opts.videoFile.size <= MAX_VIDEO_CHUNKS * RAW_CHUNK_BYTES) {
    const buf = new Uint8Array(await opts.videoFile.arrayBuffer());
    videoMime = inferVideoMime(opts.videoFile);
    const totalChunks = Math.ceil(buf.length / RAW_CHUNK_BYTES);
    videoChunks = Array.from({ length: totalChunks }, (_, idx) =>
      uint8ToBase64(buf.subarray(idx * RAW_CHUNK_BYTES, (idx + 1) * RAW_CHUNK_BYTES)),
    );
    await writeChunkList(opts.cardId, "v", videoChunks, expiresAtIso, (done, total) =>
      opts.onProgress?.(`Uploading your video (${done}/${total})...`),
    );
    videoUrl = URL.createObjectURL(new Blob([buf], { type: videoMime }));
  }

  // 4. Write the immutable card metadata document last so reads are atomic once chunks exist
  opts.onProgress?.("Finalizing your DUO Peace Card...");
  await createFirestoreDoc("duo_cards", opts.cardId, {
    message: { stringValue: opts.message },
    expiresAt: { integerValue: String(opts.expiresAt) },
    expiresAtTs: { timestampValue: expiresAtIso },
    presetKey: { stringValue: opts.presetKey },
    photoCount: { integerValue: String(photoDataUrls.length) },
    audioChunks: { integerValue: String(audioChunks.length) },
    audioMime: { stringValue: audioMime },
    audioName: { stringValue: audioChunks.length > 0 ? opts.audioName || "Your song" : "" },
    videoChunks: { integerValue: String(videoChunks.length) },
    videoMime: { stringValue: videoMime },
  });

  return {
    imageUrls: photoDataUrls,
    audioUrl,
    videoUrl,
    audioTooLarge,
  };
}

function reconstructBlobUrl(chunkBase64List: string[], mimeType: string): string | null {
  if (chunkBase64List.length === 0) return null;
  const decodedParts = chunkBase64List.map(base64ToUint8);
  const totalBytes = decodedParts.reduce((acc, part) => acc + part.length, 0);
  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const part of decodedParts) {
    combined.set(part, offset);
    offset += part.length;
  }
  const blob = new Blob([combined], { type: mimeType || "application/octet-stream" });
  return URL.createObjectURL(blob);
}

async function readChunkList(
  cardId: string,
  prefix: "p" | "a" | "v",
  count: number,
): Promise<string[]> {
  const results: string[] = [];
  const CONCURRENCY = 4;
  for (let start = 0; start < count; start += CONCURRENCY) {
    const batchCount = Math.min(CONCURRENCY, count - start);
    const batch = await Promise.all(
      Array.from({ length: batchCount }, (_, i) =>
        getFirestoreDoc(
          `duo_cards/${encodeURIComponent(cardId)}/chunks/${prefix}${start + i}`,
        ).then((d) => getString(d, "data")),
      ),
    );
    results.push(...batch);
  }
  return results;
}

export async function fetchFirebaseDuoCard(cardId: string): Promise<DuoCardPayload> {
  const cardDoc = await getFirestoreDoc(`duo_cards/${encodeURIComponent(cardId)}`);
  const message = getString(cardDoc, "message");
  const expiresAt = getInt(cardDoc, "expiresAt") || Date.now() + 7 * 86400000;
  if (expiresAt <= Date.now()) {
    throw new Error("This DUO Card has expired");
  }

  const presetKey = getString(cardDoc, "presetKey");
  const song = resolveSong(presetKey);
  const photoCount = Math.min(6, Math.max(0, getInt(cardDoc, "photoCount")));
  const audioChunkCount = Math.min(MAX_AUDIO_CHUNKS, Math.max(0, getInt(cardDoc, "audioChunks")));
  const videoChunkCount = Math.min(MAX_VIDEO_CHUNKS, Math.max(0, getInt(cardDoc, "videoChunks")));
  const audioMime = getString(cardDoc, "audioMime") || "audio/mpeg";
  const audioName = getString(cardDoc, "audioName") || null;
  const videoMime = getString(cardDoc, "videoMime") || "video/mp4";

  const [photos, audioParts, videoParts] = await Promise.all([
    readChunkList(cardId, "p", photoCount),
    readChunkList(cardId, "a", audioChunkCount),
    readChunkList(cardId, "v", videoChunkCount),
  ]);

  const audioUrl = reconstructBlobUrl(audioParts.filter(Boolean), audioMime);
  const videoUrl = reconstructBlobUrl(videoParts.filter(Boolean), videoMime);
  const mediaType: DuoMediaType | null = videoUrl ? "video" : null;

  return {
    message,
    expiresAt,
    images: photos.filter(Boolean),
    photoIds: [],
    song,
    songId: song.id,
    mediaUrl: videoUrl,
    mediaType,
    audioUrl,
    trackName: audioName,
  };
}
