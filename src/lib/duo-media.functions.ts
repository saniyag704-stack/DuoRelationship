import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const BUCKET = "duo-cards";
const MAX_SHARE_MS = 8 * 24 * 60 * 60 * 1000;
const createInput = z.object({
  cardId: z.string().uuid(),
  message: z.string().trim().min(1).max(2000),
  expiresAt: z.number().int(),
  imageUrls: z.array(z.string().max(10000000)).max(6),
  presetKey: z.enum(["lofi", "golden_hour", "midnight"]),
  mediaUrl: z.string().max(10000000).nullable(),
  mediaType: z.enum(["image", "video"]).nullable(),
  audioUrl: z.string().max(10000000).nullable(),
  audioName: z.string().max(180).nullable(),
});
const uploadInput = z.object({
  cardId: z.string().uuid(),
  token: z.string().min(32).max(256),
  path: z.string().regex(/^[0-9a-f-]{36}\/[a-z0-9-]{1,80}\.[a-z0-9]{1,8}$/i),
  expiresAt: z.number().int(),
});
const finishInput = uploadInput;
const finalizeInput = createInput.extend({ uploadToken: z.string().min(32).max(256) });

function secondsUntil(expiresAt: number) {
  const remaining = expiresAt - Date.now();
  if (remaining <= 0 || remaining > MAX_SHARE_MS) throw new Error("Invalid card expiry");
  return Math.max(1, Math.floor(remaining / 1000));
}

function createUploadToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function tokenDigest(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function readCard(cardId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("duo_cards")
    .select("upload_token_hash, expires_at")
    .eq("id", cardId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error || !data?.upload_token_hash) throw new Error("Card unavailable");
  return {
    tokenHash: data.upload_token_hash,
    expiresAt: new Date(data.expires_at).getTime(),
  };
}

export const createDuoCard = createServerFn({ method: "POST" })
  .validator((input: unknown) => createInput.parse(input))
  .handler(async ({ data }) => {
    secondsUntil(data.expiresAt);
    const uploadToken = createUploadToken();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("duo_cards").insert({
      id: data.cardId,
      message: data.message,
      expires_at: new Date(data.expiresAt).toISOString(),
      image_urls: data.imageUrls,
      preset_key: data.presetKey,
      media_url: data.mediaUrl,
      media_type: data.mediaType,
      audio_url: data.audioUrl,
      audio_name: data.audioName,
      upload_token_hash: await tokenDigest(uploadToken),
    });
    if (error) throw new Error("Card could not be created");
    return { uploadToken };
  });

export const finalizeDuoCard = createServerFn({ method: "POST" })
  .validator((input: unknown) => finalizeInput.parse(input))
  .handler(async ({ data }) => {
    const saved = await readCard(data.cardId);
    if (saved.tokenHash !== (await tokenDigest(data.uploadToken)))
      throw new Error("Card update not authorized");
    if (saved.expiresAt !== data.expiresAt) throw new Error("Invalid card expiry");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("duo_cards")
      .update({
        message: data.message,
        image_urls: data.imageUrls,
        preset_key: data.presetKey,
        media_url: data.mediaUrl,
        media_type: data.mediaType,
        audio_url: data.audioUrl,
        audio_name: data.audioName,
      })
      .eq("id", data.cardId);
    if (error) throw new Error("Card could not be completed");
  });

export const createDuoUploadUrl = createServerFn({ method: "POST" })
  .validator((input: unknown) => uploadInput.parse(input))
  .handler(async ({ data }) => {
    secondsUntil(data.expiresAt);
    if (!data.path.startsWith(`${data.cardId}/`)) throw new Error("Invalid media path");
    const saved = await readCard(data.cardId);
    if (saved.expiresAt !== data.expiresAt || saved.tokenHash !== (await tokenDigest(data.token))) {
      throw new Error("Card upload not authorized");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUploadUrl(data.path);
    if (error || !signed) throw new Error("Upload unavailable");
    return { token: signed.token };
  });

export const createDuoMediaUrl = createServerFn({ method: "POST" })
  .validator((input: unknown) => finishInput.parse(input))
  .handler(async ({ data }) => {
    if (!data.path.startsWith(`${data.cardId}/`)) throw new Error("Invalid media path");
    const saved = await readCard(data.cardId);
    const expiresIn = secondsUntil(saved.expiresAt);
    if (saved.expiresAt !== data.expiresAt || saved.tokenHash !== (await tokenDigest(data.token))) {
      throw new Error("Card media not authorized");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: link, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(data.path, expiresIn);
    if (error || !link?.signedUrl) throw new Error("Media link unavailable");
    return { url: link.signedUrl };
  });
