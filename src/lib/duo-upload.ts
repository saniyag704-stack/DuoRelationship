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
      // Last resort for very large photos: shrink hard, but keep the user's own photo.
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
