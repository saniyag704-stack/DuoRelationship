import { supabase } from "@/integrations/supabase/client";
import { createDuoMediaUrl, createDuoUploadUrl } from "./duo-media.functions";

const UPLOAD_TIMEOUT_MS = 45_000;
const MAX_DATA_URL_BYTES = 3 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1600;
const IMAGE_QUALITY = 0.82;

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

function renderDataUrlFromBitmap(
  bitmap: ImageBitmap,
  maxEdge: number,
  mimeType: "image/webp" | "image/jpeg",
  quality: number,
): string | null {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, width, height);
  const url = canvas.toDataURL(mimeType, quality);
  return url.startsWith(`data:${mimeType};base64,`) ? url : null;
}

/**
 * Compresses user gallery images into compact URL-safe tokens (`w:...` / `j:...`)
 * so partner links carry the user's actual photos across devices without cloud billing.
 */
export async function encodeGalleryImagesForLink(files: File[]): Promise<string[]> {
  if (typeof window === "undefined" || files.length === 0) return [];
  const totalBudgetChars = files.length <= 2 ? 4800 : 8400;
  const perImageBudget = Math.max(1150, Math.floor(totalBudgetChars / files.length));
  const steps: Array<[number, number]> =
    files.length === 1
      ? [
          [340, 0.62],
          [260, 0.54],
          [200, 0.45],
          [150, 0.38],
          [112, 0.32],
        ]
      : files.length === 2
        ? [
            [240, 0.54],
            [180, 0.46],
            [140, 0.38],
            [110, 0.32],
          ]
        : [
            [180, 0.48],
            [140, 0.4],
            [112, 0.34],
            [92, 0.28],
          ];

  const tokens: string[] = [];

  for (const file of files.slice(0, 6)) {
    if (!file.type.startsWith("image/")) continue;
    let bitmap: ImageBitmap | null = null;
    try {
      bitmap = await createImageBitmap(file);
      let bestToken: string | null = null;

      for (const [edge, quality] of steps) {
        const webpUrl = renderDataUrlFromBitmap(bitmap, edge, "image/webp", quality);
        const jpegUrl = webpUrl
          ? null
          : renderDataUrlFromBitmap(bitmap, edge, "image/jpeg", quality);
        const chosen = webpUrl ?? jpegUrl;
        if (!chosen) continue;

        const prefix = webpUrl ? "w:" : "j:";
        const rawB64 = chosen.split(",")[1] ?? "";
        const token = `${prefix}${toBase64Url(rawB64)}`;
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
      bitmap?.close?.();
    }
  }

  return tokens;
}

/** High-clarity browser preview copy for the card creator modal. */
export async function encodeFileForPreviewDataUrl(file: File): Promise<string> {
  if (file.type.startsWith("image/")) {
    const compressed = await compressImage(file);
    return fileToDataUrl(compressed);
  }
  return fileToDataUrl(file);
}

/** Gallery photos from phones are huge — shrink them so uploads actually finish. */
export async function compressImage(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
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
  const isImage = file.type.startsWith("image/");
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
