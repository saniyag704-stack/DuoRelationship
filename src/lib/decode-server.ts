import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  analyzeCoupleConversation,
  DuoDecodeSchema,
  GEMINI_DECODE_RESPONSE_SCHEMA,
  GEMINI_DECODE_SYSTEM_PROMPT,
  normalizeDuoDecodeResult,
  type DuoDecodeResult,
} from "@/lib/couple-analysis";

const DecodeInputSchema = z.object({
  text: z.string().optional().default(""),
  imageDataUrl: z.string().optional(),
});

export type DecodeChatResponse = {
  result: DuoDecodeResult;
  source: "gemini" | "local";
};

function parseImageDataUrl(dataUrl?: string): { mimeType: string; data: string } | null {
  if (!dataUrl) return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;
  return {
    mimeType: match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase(),
    data: match[2],
  };
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

async function callGeminiDecode(
  apiKey: string,
  text: string,
  image: { mimeType: string; data: string } | null,
): Promise<DuoDecodeResult | null> {
  const userParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> =
    [];

  if (image) {
    userParts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data,
      },
    });
  }

  const textPrompt = text
    ? `Analyze this couple conversation cleanly. Read the full context, auto-detect mood ("fight_tension" or "happy_connection"), strictly mirror the exact chat language ("hinglish", "english", or "hindi"), keep it gender-neutral with zero toxic labels, and return strict JSON.\n\nCHAT:\n${text}`
    : 'Read all visible messages in this chat screenshot carefully, auto-detect the emotional mood ("fight_tension" or "happy_connection"), strictly mirror the exact chat language ("hinglish", "english", or "hindi"), keep it gender-neutral with zero toxic labels, and return strict JSON.';

  userParts.push({ text: textPrompt });

  const payload = {
    systemInstruction: {
      parts: [{ text: GEMINI_DECODE_SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: "user",
        parts: userParts,
      },
    ],
    generationConfig: {
      temperature: 0.25,
      responseMimeType: "application/json",
      responseSchema: GEMINI_DECODE_RESPONSE_SCHEMA,
    },
  };

  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];

  for (const model of models) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (response.status === 404) {
        continue;
      }
      if (!response.ok) {
        return null;
      }

      const json = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const parsedJson = JSON.parse(stripJsonFences(rawText));
      const validated = DuoDecodeSchema.safeParse(parsedJson);
      if (!validated.success) continue;

      return normalizeDuoDecodeResult(validated.data, text || rawText);
    } catch {
      continue;
    }
  }

  return null;
}

export const decodeChatWithServer = createServerFn({ method: "POST" })
  .validator((input: unknown) => DecodeInputSchema.parse(input))
  .handler(async ({ data }): Promise<DecodeChatResponse> => {
    const cleanText = data.text.trim();
    const image = parseImageDataUrl(data.imageDataUrl);

    const apiKey = typeof process !== "undefined" ? process.env.GEMINI_API_KEY?.trim() : undefined;

    if (apiKey && (cleanText.length >= 3 || image)) {
      const geminiResult = await callGeminiDecode(apiKey, cleanText, image);
      if (geminiResult) {
        return { result: geminiResult, source: "gemini" };
      }
    }

    const fallbackSource =
      cleanText.length >= 3 ? cleanText : "Sorry, let's talk calmly and fix this together.";
    return {
      result: analyzeCoupleConversation(fallbackSource),
      source: "local",
    };
  });
