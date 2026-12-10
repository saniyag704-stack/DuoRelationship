import { supabase } from "@/integrations/supabase/client";
import { createDuoMediaUrl, createDuoUploadUrl } from "./duo-media.functions";

const UPLOAD_TIMEOUT_MS = 45_000;
const MAX_DATA_URL_BYTES = 3 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1600;
const IMAGE_QUALITY = 0.82;

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i;
const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|3gp)$/i;
const AUDIO_EXT_RE = /\.(mp3|wav|m4a|aac|ogg|opus|flac|webm|3gp|amr)$/i;

export function isImageFile(file: File): boolean {
  return file.type.startsWith("image/") || IMAGE_EXT_RE.test(file.name);
}

export function isVideoFile(file: File): boolean {
  return file.type.startsWith("video/") || VIDEO_EXT_RE.test(file.name);
}

export function isAudioFile(file: File): boolean {
  return file.type.startsWith("audio/") || AUDIO_EXT_RE.test(file.name);
}

export type PersistedDuoFile = { url: string; usedFallback: boolean };

function withTimeout<T>(promise: PromiseLike<T>, label: string): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error(`${label} timed out`)), UPLOAD_TIMEOUT_MS);
    }),
  ]);
}

export function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("File conversion failed"));
    reader.onerror = () => reject(reader.error ?? new Error("File conversion failed"));
    reader.readAsDataURL(file);
  });
}

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function uint8ToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return toBase64Url(btoa(binary));
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Strips heavy VP8X + ICCP color-profile headers from WebP when a standalone
 * VP8 / VP8L frame is present (saves ~450-600 bytes per photo in share links).
 */
function compactWebpToToken(rawBase64: string): string {
  try {
    const bytes = base64ToUint8(rawBase64);
    if (
      bytes.length < 20 ||
      String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "RIFF" ||
      String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) !== "WEBP"
    ) {
      return `w:${toBase64Url(rawBase64)}`;
    }

    let pos = 12;
    let foundAlpha = false;
    let framePrefix: "v:" | "l:" | null = null;
    let frameBytes: Uint8Array | null = null;

    while (pos + 8 <= bytes.length) {
      const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
      const sz =
        bytes[pos + 4] | (bytes[pos + 5] << 8) | (bytes[pos + 6] << 16) | (bytes[pos + 7] << 24);
      const dataStart = pos + 8;
      const dataEnd = dataStart + sz;
      if (dataEnd > bytes.length) break;

      if (id === "ALPH") {
        foundAlpha = true;
        break;
      }
      if ((id === "VP8 " || id === "VP8L") && !frameBytes) {
        framePrefix = id === "VP8 " ? "v:" : "l:";
        frameBytes = bytes.slice(dataStart, dataEnd);
      }
      pos = dataEnd + (sz % 2);
    }

    if (!foundAlpha && framePrefix && frameBytes) {
      return `${framePrefix}${uint8ToBase64Url(frameBytes)}`;
    }
  } catch {
    /* fallback to full w: token */
  }
  return `w:${toBase64Url(rawBase64)}`;
}

type DrawableSource = {
  image: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
};

async function loadDrawableImage(file: File): Promise<DrawableSource> {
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
      /* fallback to HTMLImageElement below */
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

function renderDataUrlFromSource(
  source: DrawableSource,
  maxEdge: number,
  mimeType: "image/webp" | "image/jpeg",
  quality: number,
): string | null {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#0B0B0B";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source.image, 0, 0, width, height);
  const url = canvas.toDataURL(mimeType, quality);
  return url.startsWith(`data:${mimeType};base64,`) ? url : null;
}

/**
 * Compresses user gallery images into compact URL-safe tokens (`v:` / `l:` / `w:` / `j:`)
 * keeping shared links as short as possible while still carrying the user's real photos.
 */
export async function encodeGalleryImagesForLink(files: File[]): Promise<string[]> {
  if (typeof window === "undefined" || files.length === 0) return [];
  const count = Math.min(files.length, 6);
  const totalBudgetChars = count === 1 ? 1400 : 1650;
  const perImageBudget = Math.max(240, Math.floor(totalBudgetChars / count));
  const steps: Array<[number, number]> =
    count === 1
      ? [
          [260, 0.56],
          [200, 0.48],
          [160, 0.4],
          [120, 0.32],
          [88, 0.24],
          [64, 0.18],
        ]
      : count === 2
        ? [
            [168, 0.46],
            [132, 0.38],
            [104, 0.3],
            [80, 0.24],
            [60, 0.18],
          ]
        : [
            [128, 0.38],
            [100, 0.3],
            [80, 0.24],
            [64, 0.2],
            [48, 0.16],
          ];

  const tokens: string[] = [];

  for (const file of files.slice(0, 6)) {
    if (!isImageFile(file)) continue;
    let source: DrawableSource | null = null;
    try {
      source = await loadDrawableImage(file);
      let bestToken: string | null = null;

      for (const [edge, quality] of steps) {
        const webpUrl = renderDataUrlFromSource(source, edge, "image/webp", quality);
        const token = webpUrl
          ? compactWebpToToken(webpUrl.split(",")[1] ?? "")
          : (() => {
              const jpegUrl = renderDataUrlFromSource(source, edge, "image/jpeg", quality);
              if (!jpegUrl) return null;
              return `j:${toBase64Url(jpegUrl.split(",")[1] ?? "")}`;
            })();

        if (!token) continue;
        bestToken = token;

        if (token.length <= perImageBudget) {
          break;
        }
      }

      if (bestToken) {
        tokens.push(bestToken);
      }
    } catch (error) {
      console.warn("Could not encode gallery photo for link", error);
    } finally {
      source?.cleanup();
    }
  }

  return tokens;
}

/** High-clarity browser preview copy for the card creator modal. */
export async function encodeFileForPreviewDataUrl(file: File): Promise<string> {
  if (isImageFile(file)) {
    const compressed = await compressImage(file);
    return fileToDataUrl(compressed);
  }
  return fileToDataUrl(file);
}

/** Gallery photos from phones are huge — shrink them so uploads actually finish. */
export async function compressImage(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  if (!isImageFile(file) || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", IMAGE_QUALITY),
    );
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg" });
  } catch (error) {
    console.warn("Image compression skipped", error);
    return file;
  }
}

export async function persistDuoFile(
  file: File,
  path: string,
  fallbackUrl: string,
  cardId: string,
  uploadToken: string,
  expiresAt: number,
): Promise<PersistedDuoFile> {
  const isImage = isImageFile(file);
  const payload = isImage ? await compressImage(file) : file;
  const uploadPath = payload === file ? path : path.replace(/\.[^.]+$/, ".jpg");

  try {
    const { token } = await withTimeout(
      createDuoUploadUrl({ data: { cardId, token: uploadToken, path: uploadPath, expiresAt } }),
      "Upload authorization",
    );
    const { error: uploadError } = await withTimeout(
      supabase.storage.from("duo-cards").uploadToSignedUrl(uploadPath, token, payload, {
        contentType: payload.type || "application/octet-stream",
      }),
      "Media upload",
    );
    if (uploadError) throw uploadError;

    const data = await withTimeout(
      createDuoMediaUrl({ data: { cardId, token: uploadToken, path: uploadPath, expiresAt } }),
      "Media link creation",
    );
    return { url: data.url, usedFallback: false };
  } catch (error) {
    console.warn("Cloud upload failed; using embedded media fallback", error);
    if (payload.size <= MAX_DATA_URL_BYTES) {
      return { url: await fileToDataUrl(payload), usedFallback: false };
    }
    if (isImage) {
      try {
        const tiny = await compressImage(new File([payload], payload.name, { type: payload.type }));
        if (tiny.size <= MAX_DATA_URL_BYTES) {
          return { url: await fileToDataUrl(tiny), usedFallback: false };
        }
      } catch (shrinkError) {
        console.warn("Fallback shrink failed", shrinkError);
      }
    }
    return { url: fallbackUrl, usedFallback: true };
  }
}
