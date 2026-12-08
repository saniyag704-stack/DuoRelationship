import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { randomUUID } from "node:crypto";
import { unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Plugin } from "vite";

const PY_WORKER_SCRIPT = `
import json
import os
import sys
import wave
import numpy as np
import speech_recognition as sr

os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"

recognizer = sr.Recognizer()
_whisper_model = None

def get_whisper():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel
        try:
            _whisper_model = WhisperModel("base", device="cpu", compute_type="int8", cpu_threads=8, local_files_only=True)
        except Exception:
            _whisper_model = WhisperModel("base", device="cpu", compute_type="int8", cpu_threads=8)
    return _whisper_model

def whisper_fallback(pcm, lang_pref):
    model = get_whisper()
    wlang = "hi" if lang_pref == "Hindi" else "en" if lang_pref == "English" else None
    prompt = "देवनागरी हिंदी।" if wlang == "hi" else None
    segs, info = model.transcribe(
        pcm,
        language=wlang,
        initial_prompt=prompt,
        beam_size=1,
        best_of=1,
        vad_filter=True,
        vad_parameters={"threshold": 0.5, "min_silence_duration_ms": 400, "speech_pad_ms": 180},
        condition_on_previous_text=False,
        no_speech_threshold=0.55,
        log_prob_threshold=-1.25,
        compression_ratio_threshold=2.2,
        temperature=0.0,
    )
    if wlang is None and info.language not in ("en", "hi", "ur"):
        return ""
    kept = []
    for seg in segs:
        t = seg.text.strip()
        if t and seg.no_speech_prob <= 0.55 and seg.avg_logprob >= -1.25:
            kept.append(t)
    return " ".join(kept).strip()

sys.stdout.write('{"ready":true}\\n')
sys.stdout.flush()

for raw in sys.stdin:
    raw = raw.strip()
    if not raw:
        continue
    try:
        req = json.loads(raw)
        wav_path = req.get("wav", "")
        lang_pref = req.get("lang", "auto")

        with wave.open(wav_path, "rb") as wf:
            frames = wf.readframes(wf.getnframes())
            sample_rate = wf.getframerate()
            sample_width = wf.getsampwidth()
            pcm_i16 = np.frombuffer(frames, dtype=np.int16)
            pcm = pcm_i16.astype(np.float32) / 32768.0
            duration_s = len(pcm) / max(1, sample_rate)

        rms = float(np.sqrt(np.mean(pcm * pcm))) if len(pcm) else 0.0
        peak = float(np.max(np.abs(pcm))) if len(pcm) else 0.0
        if duration_s < 0.25 or peak < 0.025 or rms < 0.006:
            sys.stdout.write('{"text":""}\\n')
            sys.stdout.flush()
            continue

        audio_data = sr.AudioData(frames, sample_rate, sample_width)
        if lang_pref == "Hindi":
            google_langs = ["hi-IN"]
        elif lang_pref == "English":
            google_langs = ["en-IN", "en-US"]
        elif lang_pref == "Hinglish":
            google_langs = ["hi-IN"]
        else:
            # Auto-detect spoken language before routing so English stays English and Hindi/Hinglish stays natural.
            try:
                model = get_whisper()
                _, info = model.transcribe(pcm, beam_size=1, best_of=1, temperature=0.0)
                google_langs = ["hi-IN"] if info.language in ("hi", "ur") else ["en-IN"]
            except Exception:
                google_langs = ["hi-IN", "en-IN"]

        out_text = ""
        used_fallback = False
        for glang in google_langs:
            try:
                out_text = recognizer.recognize_google(audio_data, language=glang).strip()
                if out_text:
                    break
            except sr.UnknownValueError:
                out_text = ""
            except sr.RequestError:
                out_text = whisper_fallback(pcm, lang_pref)
                used_fallback = True
                break

        sys.stdout.write(json.dumps({"text": out_text, "fallback": used_fallback}, ensure_ascii=False) + "\\n")
        sys.stdout.flush()
    except Exception as exc:
        sys.stdout.write(json.dumps({"text": "", "error": str(exc)}) + "\\n")
        sys.stdout.flush()
`;

/**
 * Local Vite dev-only speech-to-text bridge (`POST /__duo-stt`) supporting
 * English, Hinglish, and Hindi via Google Web Speech (`en-IN` / `hi-IN` / `en-US`)
 * with automatic offline `faster-whisper` fallback.
 */
export function devSpeechToTextPlugin(): Plugin {
  return {
    name: "duo-dev-stt",
    apply: "serve",
    configureServer(server) {
      let worker: ChildProcessWithoutNullStreams | null = null;
      let stdoutBuf = "";
      let pendingResolve: ((line: string) => void) | null = null;
      let queue: Promise<void> = Promise.resolve();
      let readyPromise: Promise<void> | null = null;

      const stopWorker = () => {
        if (worker && !worker.killed) {
          try {
            worker.kill();
          } catch {
            // ignore
          }
        }
        worker = null;
        readyPromise = null;
      };

      const ensureWorker = (): Promise<void> => {
        if (worker && !worker.killed && readyPromise) return readyPromise;
        stdoutBuf = "";
        const proc = spawn("python", ["-u", "-c", PY_WORKER_SCRIPT], {
          stdio: ["pipe", "pipe", "pipe"],
          env: { ...process.env, PYTHONIOENCODING: "utf-8" },
        });
        worker = proc;

        readyPromise = new Promise<void>((resolveReady, rejectReady) => {
          let settled = false;
          const onLine = (line: string) => {
            if (!settled && line.includes('"ready":true')) {
              settled = true;
              resolveReady();
              return;
            }
            const cb = pendingResolve;
            pendingResolve = null;
            cb?.(line);
          };

          proc.stdout.on("data", (chunk: Buffer) => {
            stdoutBuf += chunk.toString("utf8");
            let idx = stdoutBuf.indexOf("\n");
            while (idx !== -1) {
              const line = stdoutBuf.slice(0, idx).trim();
              stdoutBuf = stdoutBuf.slice(idx + 1);
              if (line) onLine(line);
              idx = stdoutBuf.indexOf("\n");
            }
          });

          proc.on("exit", () => {
            worker = null;
            readyPromise = null;
            if (!settled) {
              settled = true;
              rejectReady(new Error("Speech worker exited"));
            }
            const cb = pendingResolve;
            pendingResolve = null;
            cb?.('{"text":""}');
          });
        });

        return readyPromise;
      };

      // Pre-warm lightweight Python worker so first mic click has zero startup lag.
      void ensureWorker().catch(() => undefined);

      const transcribeFile = (
        wavPath: string,
        lang: string,
        mode: string,
      ): Promise<{ text: string }> => {
        const task = queue.then(async () => {
          await ensureWorker();
          if (!worker) return { text: "" };
          const rawLine = await new Promise<string>((resolve) => {
            const timer = setTimeout(() => {
              if (pendingResolve === resolve) pendingResolve = null;
              resolve('{"text":""}');
            }, 15000);
            pendingResolve = (line) => {
              clearTimeout(timer);
              resolve(line);
            };
            worker?.stdin.write(`${JSON.stringify({ wav: wavPath, lang, mode })}\n`);
          });
          try {
            const parsed = JSON.parse(rawLine) as { text?: string };
            return { text: (parsed.text ?? "").trim() };
          } catch {
            return { text: "" };
          }
        });
        queue = task.then(
          () => undefined,
          () => undefined,
        );
        return task;
      };

      server.httpServer?.once("close", stopWorker);

      server.middlewares.use("/__duo-stt", (req, res, next) => {
        if (req.method !== "POST") return next();
        const urlObj = new URL(req.url || "/", "http://localhost");
        const lang = urlObj.searchParams.get("lang") || "auto";
        const mode = urlObj.searchParams.get("mode") || "final";
        const chunks: Buffer[] = [];
        let total = 0;
        const MAX_BYTES = 5 * 1024 * 1024;

        req.on("data", (c: Buffer) => {
          total += c.length;
          if (total <= MAX_BYTES) chunks.push(c);
        });

        req.on("end", async () => {
          if (total === 0 || total > MAX_BYTES) {
            res.statusCode = 400;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ text: "" }));
            return;
          }
          const wavPath = path.join(os.tmpdir(), `duo-stt-${randomUUID()}.wav`);
          try {
            await writeFile(wavPath, Buffer.concat(chunks));
            const result = await transcribeFile(wavPath, lang, mode);
            res.statusCode = 200;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(result));
          } catch {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ text: "" }));
          } finally {
            await unlink(wavPath).catch(() => undefined);
          }
        });
      });
    },
  };
}
