import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";

// Force single-threaded WebAssembly inside the dedicated Worker so static builds work without COOP/COEP headers.
env.allowLocalModels = false;
env.useBrowserCache = true;
const onnxWasm = (env.backends as { onnx?: { wasm?: { numThreads?: number; proxy?: boolean } } })
  ?.onnx?.wasm;
if (onnxWasm) {
  onnxWasm.numThreads = 1;
  onnxWasm.proxy = false;
}

type LoadMessage = {
  type: "load";
};

type TranscribeMessage = {
  type: "transcribe";
  id: number;
  audio: Float32Array;
  language?: "hindi" | "english";
};

type WorkerRequest = LoadMessage | TranscribeMessage;

const MODEL_ID = "Xenova/whisper-tiny";

const HALLUCINATION_PATTERNS = [
  /^\[.*\]$/,
  /^\(.*\)$/,
  /^(thank you|thanks for watching|subtitles by|subscribe|you)\.?$/i,
  /^[\s.,!?…-]+$/,
];

const workerScope = self as unknown as {
  postMessage: (message: unknown) => void;
  addEventListener: typeof self.addEventListener;
};

let asrPromise: Promise<AutomaticSpeechRecognitionPipeline> | null = null;

function sanitizeTranscript(raw: string): string {
  const cleaned = raw
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  for (const pat of HALLUCINATION_PATTERNS) {
    if (pat.test(cleaned)) return "";
  }
  return cleaned;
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
            const pct = Math.min(99, Math.max(0, Math.round((sumLoaded / sumTotal) * 100)));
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

workerScope.addEventListener("message", async (ev: MessageEvent<WorkerRequest>) => {
  const msg = ev.data;
  if (msg.type === "load") {
    try {
      await getPipeline();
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
      const options: Record<string, unknown> = {
        task: "transcribe",
        return_timestamps: false,
      };
      if (msg.language) {
        options.language = msg.language;
      }
      const output = await transcriber(msg.audio, options);
      const rawText = Array.isArray(output)
        ? output.map((item) => item.text ?? "").join(" ")
        : (output?.text ?? "");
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
