import {
  env,
  pipeline,
  Tensor,
  type AutomaticSpeechRecognitionPipeline,
} from "@huggingface/transformers";

// Force single-threaded WebAssembly inside the dedicated Worker so static builds work without COOP/COEP headers.
env.allowLocalModels = false;
env.useBrowserCache = true;
const onnxWasm = (env.backends as { onnx?: { wasm?: { numThreads?: number; proxy?: boolean } } })
  ?.onnx?.wasm;
if (onnxWasm) {
  onnxWasm.numThreads = 1;
  onnxWasm.proxy = false;
}

type LangPref = "auto" | "English" | "Hinglish" | "Hindi";

type LoadMessage = {
  type: "load";
};

type TranscribeMessage = {
  type: "transcribe";
  id: number;
  utteranceId?: number;
  isInterim?: boolean;
  audio: Float32Array;
  languagePref?: LangPref;
};

type WorkerRequest = LoadMessage | TranscribeMessage;

const MODEL_ID = "Xenova/whisper-base";

const HALLUCINATION_PATTERNS = [
  /^\[.*\]$/,
  /^\(.*\)$/,
  /^(thank you|thanks for watching|subtitles by|subscribe|you)\.?$/i,
  /^[\s.,!?…-]+$/,
];

const UNWANTED_SCRIPT_REGEX =
  /[\u0400-\u052F\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0980-\u0DFF\u0E00-\u109F\u1100-\u11FF\u3000-\u9FFF\uAC00-\uD7AF\uFB50-\uFDFF\uFE70-\uFEFF]/;

const workerScope = self as unknown as {
  postMessage: (message: unknown) => void;
  addEventListener: typeof self.addEventListener;
};

let asrPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
let cachedHiSuppressTokens: number[] | null = null;
const utteranceLangCache = new Map<number, "english" | "hindi">();

function isAllowedTranscriptChar(ch: string): boolean {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return false;
  return (
    (cp >= 0x20 && cp <= 0x7e) || (cp >= 0x0900 && cp <= 0x097f) || (cp >= 0x2013 && cp <= 0x2026)
  );
}

function sanitizeTranscript(raw: string): string {
  const withoutTags = raw.replace(/\[[^\]]*\]/g, " ").replace(/\([^)]*\)/g, " ");
  const filtered = Array.from(withoutTags).filter(isAllowedTranscriptChar).join("");
  const cleaned = filtered
    .replace(/^\.{2,}\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  for (const pat of HALLUCINATION_PATTERNS) {
    if (pat.test(cleaned)) return "";
  }
  return cleaned;
}

function getHiSuppressTokens(transcriber: AutomaticSpeechRecognitionPipeline): number[] {
  if (cachedHiSuppressTokens) return cachedHiSuppressTokens;
  const genCfg = (
    transcriber.model as unknown as {
      generation_config?: {
        suppress_tokens?: number[];
        decoder_start_token_id?: number;
      };
    }
  )?.generation_config;
  const baseSuppress = new Set<number>(genCfg?.suppress_tokens ?? []);
  const specialEnd = genCfg?.decoder_start_token_id ?? 50257;
  for (let id = 0; id < specialEnd; id++) {
    try {
      const tok = transcriber.tokenizer.decode([id], { skip_special_tokens: true });
      if (tok && UNWANTED_SCRIPT_REGEX.test(tok)) {
        baseSuppress.add(id);
      }
    } catch {
      // ignore invalid byte sequences
    }
  }
  cachedHiSuppressTokens = Array.from(baseSuppress);
  return cachedHiSuppressTokens;
}

async function getPipeline(): Promise<AutomaticSpeechRecognitionPipeline> {
  if (!asrPromise) {
    const fileBytes = new Map<string, { loaded: number; total: number }>();
    let highestPct = 0;

    asrPromise = (
      pipeline as unknown as (
        task: string,
        model: string,
        options: Record<string, unknown>,
      ) => Promise<AutomaticSpeechRecognitionPipeline>
    )("automatic-speech-recognition", MODEL_ID, {
      dtype: {
        encoder_model: "q8",
        decoder_model_merged: "q8",
      },
      device: "wasm",
      progress_callback: (info: {
        status?: string;
        file?: string;
        loaded?: number;
        total?: number;
        progress?: number;
      }) => {
        if (info.status === "progress") {
          const key = info.file || "model";
          if (typeof info.loaded === "number" && typeof info.total === "number" && info.total > 0) {
            fileBytes.set(key, { loaded: info.loaded, total: info.total });
            let sumLoaded = 0;
            let sumTotal = 0;
            for (const entry of fileBytes.values()) {
              sumLoaded += entry.loaded;
              sumTotal += entry.total;
            }
            const totalExpected = Math.max(sumTotal, 76_000_000);
            const pct = Math.min(99, Math.max(0, Math.round((sumLoaded / totalExpected) * 100)));
            highestPct = Math.max(highestPct, pct);
          } else if (typeof info.progress === "number") {
            highestPct = Math.max(highestPct, Math.min(99, Math.max(0, Math.round(info.progress))));
          }
          workerScope.postMessage({ type: "progress", progress: highestPct });
        }
      },
    });
  }
  return asrPromise;
}

async function resolveLanguage(
  transcriber: AutomaticSpeechRecognitionPipeline,
  audio: Float32Array,
  pref: LangPref,
  utteranceId?: number,
): Promise<"english" | "hindi"> {
  if (pref === "English") return "english";
  if (pref === "Hindi") return "hindi";

  // Reuse language decision across interim/final snapshots of the same utterance to avoid double-encoding.
  if (typeof utteranceId === "number" && utteranceLangCache.has(utteranceId)) {
    return utteranceLangCache.get(utteranceId)!;
  }

  try {
    const inputs = await (
      transcriber.processor as unknown as (a: Float32Array) => Promise<Record<string, unknown>>
    )(audio);
    const genCfg = (
      transcriber.model as unknown as {
        generation_config?: {
          decoder_start_token_id?: number;
          lang_to_id?: Record<string, number>;
        };
      }
    )?.generation_config;
    const startId = genCfg?.decoder_start_token_id;
    const langMap = genCfg?.lang_to_id;
    if (typeof startId === "number" && langMap) {
      const out = await (
        transcriber.model as unknown as {
          forward: (args: Record<string, unknown>) => Promise<{ logits: { data: Float32Array } }>;
        }
      ).forward({
        ...inputs,
        decoder_input_ids: new Tensor("int64", BigInt64Array.from([BigInt(startId)]), [1, 1]),
      });
      const logits = out.logits.data;
      const enScore = logits[langMap["<|en|>"]] ?? -Infinity;
      const hiScore = Math.max(
        logits[langMap["<|hi|>"]] ?? -Infinity,
        logits[langMap["<|ur|>"]] ?? -Infinity,
      );
      const hiBias = pref === "Hinglish" ? 1.0 : 0;
      const lang: "english" | "hindi" = hiScore + hiBias >= enScore ? "hindi" : "english";
      if (typeof utteranceId === "number") {
        utteranceLangCache.set(utteranceId, lang);
        if (utteranceLangCache.size > 16) {
          const oldest = utteranceLangCache.keys().next().value;
          if (oldest !== undefined) utteranceLangCache.delete(oldest);
        }
      }
      return lang;
    }
  } catch {
    // Fall back safely
  }
  return pref === "Hinglish" ? "hindi" : "english";
}

workerScope.addEventListener("message", async (ev: MessageEvent<WorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "load") {
    try {
      const transcriber = await getPipeline();
      getHiSuppressTokens(transcriber);
      workerScope.postMessage({ type: "ready" });
    } catch (err) {
      asrPromise = null;
      workerScope.postMessage({
        type: "error",
        error: err instanceof Error ? err.message : "Failed to initialize speech model",
      });
    }
    return;
  }

  if (msg.type === "transcribe") {
    try {
      const transcriber = await getPipeline();
      const lang = await resolveLanguage(
        transcriber,
        msg.audio,
        msg.languagePref ?? "auto",
        msg.utteranceId,
      );
      const suppressTokens = lang === "hindi" ? getHiSuppressTokens(transcriber) : undefined;
      const output = await transcriber(msg.audio, {
        language: lang,
        task: "transcribe",
        return_timestamps: false,
        max_new_tokens: msg.isInterim ? 42 : 96,
        ...(suppressTokens ? { suppress_tokens: suppressTokens } : {}),
      });
      const rawText = Array.isArray(output)
        ? output.map((item) => item.text ?? "").join(" ")
        : (output?.text ?? "");

      if (!msg.isInterim && typeof msg.utteranceId === "number") {
        utteranceLangCache.delete(msg.utteranceId);
      }

      workerScope.postMessage({
        type: "result",
        id: msg.id,
        text: sanitizeTranscript(rawText),
      });
    } catch (err) {
      workerScope.postMessage({
        type: "result",
        id: msg.id,
        text: "",
        error: err instanceof Error ? err.message : "Transcription error",
      });
    }
  }
});
