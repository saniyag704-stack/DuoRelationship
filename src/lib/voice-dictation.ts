export type DictationLang = "English" | "Hinglish" | "Hindi";

export type DictationErrorKind = "unsupported" | "denied" | "no-mic" | "failed";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence?: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onaudiostart?: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function isAndroidDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent);
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/**
 * Normalizes SpeechRecognition result lists, removing Android Chrome's overlapping/duplicate
 * cumulative chunks so spoken sentences never stutter or double.
 */
export function mergeSpeechRecognitionResults(results: {
  length: number;
  [index: number]: {
    isFinal: boolean;
    length: number;
    [altIdx: number]: { transcript: string; confidence?: number };
  };
}): string {
  const parts: string[] = [];
  for (let i = 0; i < results.length; i++) {
    const resItem = results[i];
    const alt = resItem[0];
    const chunk = alt?.transcript?.trim() ?? "";
    if (!chunk) continue;
    if (
      resItem.isFinal &&
      typeof alt?.confidence === "number" &&
      alt.confidence > 0 &&
      alt.confidence < 0.35
    ) {
      continue;
    }
    const prev = parts[parts.length - 1];
    if (prev) {
      const prevLower = prev.toLowerCase();
      const chunkLower = chunk.toLowerCase();
      if (chunkLower === prevLower || prevLower.endsWith(chunkLower)) {
        continue;
      }
      if (chunkLower.startsWith(prevLower)) {
        parts[parts.length - 1] = chunk;
        continue;
      }
    }
    parts.push(chunk);
  }
  return parts.join(" ");
}

function getSpeechRecognitionCtor(): BrowserSpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function joinSpokenText(base: string, spoken: string): string {
  const b = base.trimEnd();
  const s = spoken.trim();
  if (!b) return s;
  if (!s) return b;
  return `${b} ${s}`;
}

function resampleTo16kFloat32(samples: Float32Array, sourceRate: number): Float32Array {
  const targetRate = 16000;
  if (sourceRate === targetRate) return samples;
  const ratio = sourceRate / targetRate;
  const targetLength = Math.max(1, Math.round(samples.length / ratio));
  const out = new Float32Array(targetLength);
  for (let i = 0; i < targetLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += samples[j];
      count++;
    }
    out[i] = count > 0 ? sum / count : (samples[start] ?? 0);
  }
  return out;
}

function encode16kPcmWav(pcm16k: Float32Array): Blob {
  const targetRate = 16000;
  const buffer = new ArrayBuffer(44 + pcm16k.length * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + pcm16k.length * 2, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, pcm16k.length * 2, true);

  let offset = 44;
  for (let i = 0; i < pcm16k.length; i++) {
    const clamped = Math.max(-1, Math.min(1, pcm16k[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function concatFloat32(chunks: Float32Array[]): Float32Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

// Singleton in-browser Whisper WASM worker (only spawned on demand when native STT isn't available).
let whisperWorker: Worker | null = null;
let whisperReady = false;
let whisperLoadPromise: Promise<void> | null = null;
let whisperReqSeq = 0;
const whisperProgressListeners = new Set<(progress: number) => void>();
const whisperPending = new Map<number, (text: string) => void>();
let localDevProbeFailed = false;

function ensureWhisperWorker(onProgress?: (progress: number) => void): Promise<void> {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return Promise.reject(new Error("Web Workers unavailable"));
  }
  if (onProgress) whisperProgressListeners.add(onProgress);
  if (whisperReady && whisperWorker) return Promise.resolve();
  if (whisperLoadPromise) return whisperLoadPromise;

  whisperWorker = new Worker(new URL("./whisper-worker.ts", import.meta.url), {
    type: "module",
  });

  whisperLoadPromise = new Promise<void>((resolve, reject) => {
    const w = whisperWorker!;
    w.onmessage = (
      ev: MessageEvent<{
        type: "progress" | "ready" | "error" | "result";
        progress?: number;
        id?: number;
        text?: string;
        error?: string;
      }>,
    ) => {
      const msg = ev.data;
      if (msg.type === "progress" && typeof msg.progress === "number") {
        whisperProgressListeners.forEach((fn) => fn(msg.progress!));
        return;
      }
      if (msg.type === "ready") {
        whisperReady = true;
        resolve();
        return;
      }
      if (msg.type === "error") {
        whisperLoadPromise = null;
        whisperReady = false;
        whisperWorker?.terminate();
        whisperWorker = null;
        reject(new Error(msg.error ?? "Whisper load failed"));
        return;
      }
      if (msg.type === "result" && typeof msg.id === "number") {
        const cb = whisperPending.get(msg.id);
        whisperPending.delete(msg.id);
        cb?.(msg.text ?? "");
      }
    };
    w.onerror = () => {
      whisperLoadPromise = null;
      whisperReady = false;
      whisperWorker?.terminate();
      whisperWorker = null;
      reject(new Error("Whisper worker crashed"));
    };
    w.postMessage({ type: "load" });
  });

  return whisperLoadPromise;
}

async function transcribeViaBrowserWhisper(
  pcm16k: Float32Array,
  languagePref: "auto" | DictationLang,
  utteranceId: number,
  isInterim: boolean,
): Promise<string> {
  await ensureWhisperWorker();
  if (!whisperWorker) return "";
  const id = ++whisperReqSeq;
  return new Promise<string>((resolve) => {
    const timer = setTimeout(() => {
      whisperPending.delete(id);
      resolve("");
    }, 25000);
    whisperPending.set(id, (text) => {
      clearTimeout(timer);
      resolve(text.trim());
    });
    // Copy slice so ownership transfer never mutates caller buffer if reused.
    const audioCopy = new Float32Array(pcm16k);
    whisperWorker!.postMessage(
      { type: "transcribe", id, utteranceId, isInterim, audio: audioCopy, languagePref },
      [audioCopy.buffer],
    );
  });
}

function isLocalDevHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location?.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

function isNonGoogleSpeechEnv(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /Electron|Antigravity|Firefox|Brave|HeadlessChrome/i.test(ua);
}

/**
 * Quietly pre-warms the offline voice model in environments where native Web Speech isn't available
 * so tapping the Simulator microphone starts transcribing immediately.
 */
export function warmUpVoiceDictation(): void {
  if (typeof window === "undefined") return;
  let brokenFlag = false;
  try {
    brokenFlag = window.sessionStorage?.getItem("duo_stt_native_broken") === "1";
  } catch {
    // ignore storage access errors
  }
  const hasNative = Boolean(getSpeechRecognitionCtor());
  if ((!hasNative || brokenFlag || isNonGoogleSpeechEnv()) && !isLocalDevHost()) {
    void ensureWhisperWorker().catch(() => undefined);
  }
}

export type VoiceSessionHandle = {
  stop: (opts?: { discard?: boolean }) => void;
};

export async function startVoiceDictation(opts: {
  lang: DictationLang;
  explicitPref: "auto" | DictationLang;
  onModeChange?: (mode: "browser" | "local" | "whisper") => void;
  onStatusChange?: (statusText: string | null) => void;
  onLevel?: (level: number) => void;
  onLiveTranscript: (text: string) => void;
  onSegmentBreak: () => void;
  onFinalChunk: (text: string) => void;
  onError: (kind: DictationErrorKind) => void;
  onStop: () => void;
}): Promise<VoiceSessionHandle> {
  let stopped = false;
  let discarded = false;
  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let processor: ScriptProcessorNode | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let muteGain: GainNode | null = null;
  let levelRaf = 0;
  let recognition: BrowserSpeechRecognition | null = null;
  let restartTimer: ReturnType<typeof setTimeout> | null = null;
  let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  let levelDecayTimer: ReturnType<typeof setTimeout> | null = null;
  let fallbackActive = false;
  let fallbackEngine: "local" | "whisper" =
    isLocalDevHost() && !localDevProbeFailed ? "local" : "whisper";

  const cleanupAudioGraph = () => {
    if (levelRaf) {
      cancelAnimationFrame(levelRaf);
      levelRaf = 0;
    }
    if (processor) {
      processor.onaudioprocess = null;
      try {
        processor.disconnect();
      } catch {
        // ignore
      }
      processor = null;
    }
    if (sourceNode) {
      try {
        sourceNode.disconnect();
      } catch {
        // ignore
      }
      sourceNode = null;
    }
    if (muteGain) {
      try {
        muteGain.disconnect();
      } catch {
        // ignore
      }
      muteGain = null;
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => undefined);
      audioCtx = null;
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    opts.onLevel?.(0);
  };

  const cleanupRecognition = () => {
    if (watchdogTimer) {
      clearTimeout(watchdogTimer);
      watchdogTimer = null;
    }
    if (restartTimer) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
    if (levelDecayTimer) {
      clearTimeout(levelDecayTimer);
      levelDecayTimer = null;
    }
    if (recognition) {
      const rec = recognition;
      recognition = null;
      rec.onstart = null;
      rec.onaudiostart = null;
      rec.onsoundstart = null;
      rec.onspeechstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort?.();
        } catch {
          // ignore
        }
      }
    }
  };

  const stopAll = (discard = false) => {
    if (discard) discarded = true;
    if (stopped) return;
    stopped = true;
    cleanupRecognition();
    cleanupAudioGraph();
    opts.onStatusChange?.(null);
    opts.onStop();
  };

  let speechChunks: Float32Array[] = [];
  let hasVoiceInChunk = false;
  let speechFrameStreak = 0;
  let lastVoiceAt = 0;
  let chunkStartAt = Date.now();
  let lastInterimAt = 0;
  let interimInFlight = false;
  let utteranceSeq = 0;
  let ambientSum = 0;
  let ambientCount = 0;
  let uploadChain: Promise<void> = Promise.resolve();

  const sttLang =
    opts.explicitPref === "auto" ? (opts.lang === "Hindi" ? "Hindi" : "auto") : opts.explicitPref;
  const whisperPref: "auto" | DictationLang = opts.explicitPref;

  const transcribeChunk = async (
    captured: Float32Array,
    sampleRate: number,
    mode: "interim" | "final",
    utteranceId: number,
  ): Promise<string> => {
    const pcm16k = resampleTo16kFloat32(captured, sampleRate);

    if (fallbackEngine === "local") {
      try {
        const res = await fetch(`/__duo-stt?lang=${encodeURIComponent(sttLang)}&mode=${mode}`, {
          method: "POST",
          headers: { "Content-Type": "audio/wav" },
          body: encode16kPcmWav(pcm16k),
        });
        if (res.ok) {
          const data = (await res.json()) as { text?: string };
          return (data.text ?? "").trim();
        }
        // Static build or /__duo-stt missing -> seamlessly fall back to in-browser Whisper.
        fallbackEngine = "whisper";
        opts.onModeChange?.("whisper");
      } catch {
        fallbackEngine = "whisper";
        opts.onModeChange?.("whisper");
      }
    }

    return transcribeViaBrowserWhisper(pcm16k, whisperPref, utteranceId, mode === "interim");
  };

  const triggerInterimSnapshot = () => {
    if (
      !fallbackActive ||
      !hasVoiceInChunk ||
      interimInFlight ||
      speechChunks.length === 0 ||
      !audioCtx
    ) {
      return;
    }
    const captured = concatFloat32(speechChunks);
    const rate = audioCtx.sampleRate;
    if (captured.length < rate * 0.4) return;

    const mySeq = utteranceSeq;
    interimInFlight = true;
    lastInterimAt = Date.now();

    uploadChain = uploadChain.then(async () => {
      if (discarded || stopped || mySeq !== utteranceSeq) {
        interimInFlight = false;
        return;
      }
      try {
        const text = await transcribeChunk(captured, rate, "interim", mySeq);
        if (text && !discarded && !stopped && mySeq === utteranceSeq) {
          opts.onLiveTranscript(text);
        }
      } catch {
        // ignore transient errors on interim snapshot
      } finally {
        interimInFlight = false;
      }
    });
  };

  const flushFallbackChunk = () => {
    if (!fallbackActive || !hasVoiceInChunk || speechChunks.length === 0 || !audioCtx) {
      speechChunks = [];
      hasVoiceInChunk = false;
      speechFrameStreak = 0;
      chunkStartAt = Date.now();
      return;
    }
    const captured = concatFloat32(speechChunks);
    const rate = audioCtx.sampleRate;
    const expectedSeq = utteranceSeq;
    // Advance utteranceSeq synchronously so any queued interim snapshot for this utterance skips immediately.
    utteranceSeq += 1;
    speechChunks = [];
    hasVoiceInChunk = false;
    speechFrameStreak = 0;
    chunkStartAt = Date.now();
    lastInterimAt = 0;

    if (captured.length < rate * 0.25) return;

    uploadChain = uploadChain.then(async () => {
      try {
        const text = await transcribeChunk(captured, rate, "final", expectedSeq);
        if (text && !discarded) {
          opts.onFinalChunk(text);
        }
      } catch {
        // ignore transient chunk errors
      }
    });
  };

  const attachAudioStream = async (captureForFallback: boolean): Promise<boolean> => {
    if (stopped) return false;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      if (captureForFallback) {
        opts.onError("unsupported");
        stopAll();
      }
      return false;
    }
    if (!stream) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      } catch (err) {
        if (captureForFallback) {
          const name = err instanceof DOMException ? err.name : "";
          opts.onError(
            name === "NotFoundError" || name === "DevicesNotFoundError" ? "no-mic" : "denied",
          );
          stopAll();
        }
        return false;
      }
    }

    if (stopped) {
      cleanupAudioGraph();
      return false;
    }

    const AudioCtxCtor = getAudioContextCtor();
    if (!audioCtx && AudioCtxCtor) {
      try {
        audioCtx = new AudioCtxCtor();
        if (audioCtx.state === "suspended") {
          await audioCtx.resume().catch(() => undefined);
        }
        sourceNode = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        sourceNode.connect(analyser);

        if (captureForFallback) {
          processor = audioCtx.createScriptProcessor(2048, 1, 1);
          muteGain = audioCtx.createGain();
          muteGain.gain.value = 0;
          sourceNode.connect(processor);
          processor.connect(muteGain);
          muteGain.connect(audioCtx.destination);

          processor.onaudioprocess = (ev) => {
            if (stopped || !fallbackActive) return;
            const inputData = ev.inputBuffer.getChannelData(0);

            let sumSq = 0;
            let peakAbs = 0;
            for (let i = 0; i < inputData.length; i++) {
              const v = inputData[i];
              sumSq += v * v;
              const a = Math.abs(v);
              if (a > peakAbs) peakAbs = a;
            }
            const rms = Math.sqrt(sumSq / inputData.length);
            const now = Date.now();

            if (ambientCount < 4 && rms < 0.025) {
              ambientSum += rms;
              ambientCount += 1;
            }
            const ambientRms = ambientCount > 0 ? ambientSum / ambientCount : 0.005;
            const speechRmsThreshold = Math.max(0.0045, ambientRms * 1.5);
            const isSpeechFrame = rms > speechRmsThreshold && peakAbs > 0.012;

            if (isSpeechFrame) {
              speechFrameStreak += 1;
              lastVoiceAt = now;
              if (speechFrameStreak >= 1) {
                hasVoiceInChunk = true;
              }
            } else {
              speechFrameStreak = 0;
            }

            if (hasVoiceInChunk || speechChunks.length < 6) {
              speechChunks.push(new Float32Array(inputData));
            }

            const elapsed = now - chunkStartAt;
            const silenceGap = now - lastVoiceAt;
            if (hasVoiceInChunk && ((silenceGap >= 500 && elapsed >= 550) || elapsed >= 8500)) {
              flushFallbackChunk();
            } else if (
              hasVoiceInChunk &&
              !interimInFlight &&
              whisperReady &&
              now - lastInterimAt >= 1300 &&
              elapsed >= 650
            ) {
              triggerInterimSnapshot();
            } else if (!hasVoiceInChunk && speechChunks.length > 8) {
              speechChunks = speechChunks.slice(-5);
              chunkStartAt = now;
            }
          };
        }

        const meterBuf = new Uint8Array(analyser.fftSize);
        const updateMeter = () => {
          if (stopped) return;
          analyser.getByteTimeDomainData(meterBuf);
          let peak = 0;
          for (let i = 0; i < meterBuf.length; i++) {
            const amp = Math.abs(meterBuf[i] - 128);
            if (amp > peak) peak = amp;
          }
          opts.onLevel?.(Math.min(100, Math.round((peak / 48) * 100)));
          levelRaf = requestAnimationFrame(updateMeter);
        };
        levelRaf = requestAnimationFrame(updateMeter);
      } catch {
        // AudioContext failed to initialize
      }
    }
    if (captureForFallback && !processor) {
      opts.onError("unsupported");
      stopAll();
      return false;
    }
    return true;
  };

  const activateAudioFallback = async (reason?: "network-or-unsupported") => {
    if (stopped || fallbackActive) return;
    cleanupRecognition();
    fallbackActive = true;

    if (reason === "network-or-unsupported") {
      try {
        window.sessionStorage?.setItem("duo_stt_native_broken", "1");
      } catch {
        // ignore storage errors
      }
    }

    const ok = await attachAudioStream(true);
    if (!ok || stopped) return;

    lastVoiceAt = Date.now();
    chunkStartAt = Date.now();
    lastInterimAt = 0;

    if (fallbackEngine === "local") {
      // Probe /__duo-stt once on localhost so vite preview doesn't stall before switching to Whisper.
      try {
        const probe = await fetch(`/__duo-stt?lang=auto&mode=probe`, {
          method: "POST",
          headers: { "Content-Type": "audio/wav" },
          body: new Blob([], { type: "audio/wav" }),
        });
        if (probe.status === 404) {
          localDevProbeFailed = true;
          fallbackEngine = "whisper";
        }
      } catch {
        localDevProbeFailed = true;
        fallbackEngine = "whisper";
      }
    }

    if (stopped) return;
    opts.onModeChange?.(fallbackEngine);

    if (fallbackEngine === "whisper" && !whisperReady) {
      const prefix =
        opts.lang === "Hindi"
          ? "वॉइस मॉडल लोड हो रहा है…"
          : opts.lang === "Hinglish"
            ? "Voice model load ho raha hai…"
            : "Loading voice model…";
      opts.onStatusChange?.(`${prefix} (first time)`);
      const onProgress = (pct: number) => {
        if (!stopped && fallbackActive && !whisperReady) {
          opts.onStatusChange?.(`${prefix} ${pct}%`);
        }
      };
      try {
        await ensureWhisperWorker(onProgress);
        whisperProgressListeners.delete(onProgress);
        if (!stopped) {
          opts.onStatusChange?.(null);
          // Transcribe any words spoken while model finished downloading!
          if (hasVoiceInChunk) {
            triggerInterimSnapshot();
          }
        }
      } catch {
        whisperProgressListeners.delete(onProgress);
        if (!stopped) {
          opts.onError("unsupported");
          stopAll();
        }
      }
    }
  };

  let nativeBrokenInSession = false;
  try {
    nativeBrokenInSession = window.sessionStorage?.getItem("duo_stt_native_broken") === "1";
  } catch {
    // ignore
  }

  const SpeechCtor = nativeBrokenInSession ? null : getSpeechRecognitionCtor();
  if (!SpeechCtor) {
    void activateAudioFallback();
    return {
      stop: (stopOpts) => {
        if (fallbackActive && !stopOpts?.discard) flushFallbackChunk();
        stopAll(stopOpts?.discard);
      },
    };
  }

  const recognitionLang =
    opts.explicitPref === "Hindi" || opts.explicitPref === "Hinglish"
      ? "hi-IN"
      : opts.explicitPref === "English"
        ? "en-IN"
        : opts.lang === "English"
          ? "en-IN"
          : "hi-IN";

  let consecutiveEmptyEnds = 0;
  const androidBrowser = isAndroidDevice();

  const startNativeSession = () => {
    if (stopped || fallbackActive) return;
    const rec = new SpeechCtor();
    recognition = rec;
    // Android Chrome's continuous=true stalls/duplicates on many devices; continuous=false + fast onend restart streams reliably.
    rec.continuous = !androidBrowser;
    rec.interimResults = true;
    rec.lang = recognitionLang;

    let didStart = false;
    let hadResultThisSession = false;

    // Wait generously (8s) if permission is "prompt" or unqueryable (e.g. iOS Safari) so user has time to tap Allow.
    const scheduleStartupWatchdog = (ms: number) => {
      if (watchdogTimer) clearTimeout(watchdogTimer);
      watchdogTimer = setTimeout(() => {
        if (!didStart && !stopped && !fallbackActive) {
          void activateAudioFallback("network-or-unsupported");
        }
      }, ms);
    };
    scheduleStartupWatchdog(8000);
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      void navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((perm) => {
          if (perm.state === "granted" && !didStart && !stopped && !fallbackActive) {
            scheduleStartupWatchdog(1800);
          }
        })
        .catch(() => undefined);
    }

    const pulseNativeLevel = (lvl: number) => {
      if (stopped || fallbackActive) return;
      opts.onLevel?.(lvl);
      if (levelDecayTimer) clearTimeout(levelDecayTimer);
      levelDecayTimer = setTimeout(() => {
        if (!stopped && !fallbackActive) opts.onLevel?.(18);
      }, 420);
    };

    rec.onstart = () => {
      didStart = true;
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      opts.onModeChange?.("browser");
      opts.onStatusChange?.(null);
      // Do NOT open a competing getUserMedia stream here: Android/iOS/Windows mic drivers abort SpeechRecognition on concurrent capture.
      pulseNativeLevel(24);
    };

    rec.onaudiostart = () => pulseNativeLevel(32);
    rec.onsoundstart = () => pulseNativeLevel(58);
    rec.onspeechstart = () => pulseNativeLevel(78);

    rec.onresult = (event) => {
      if (stopped || fallbackActive) return;
      hadResultThisSession = true;
      consecutiveEmptyEnds = 0;
      pulseNativeLevel(86);
      opts.onLiveTranscript(mergeSpeechRecognitionResults(event.results));
    };

    rec.onerror = (event) => {
      if (stopped || fallbackActive) return;
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (event.error === "no-speech") {
        // Normal silence pause; let onend restart seamlessly without falling back.
        return;
      }
      if (event.error === "aborted" && didStart) {
        // Transient OS audio focus hiccup; let onend restart instead of poisoning session.
        return;
      }
      if (event.error === "not-allowed") {
        // Verify whether mic permission was genuinely denied by the user vs service-blocked.
        if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
          void navigator.mediaDevices
            .getUserMedia({ audio: true })
            .then((probeStream) => {
              probeStream.getTracks().forEach((t) => t.stop());
              void activateAudioFallback("network-or-unsupported");
            })
            .catch(() => {
              opts.onError("denied");
              stopAll();
            });
        } else {
          opts.onError("denied");
          stopAll();
        }
        return;
      }
      if (event.error === "service-not-allowed") {
        void activateAudioFallback("network-or-unsupported");
        return;
      }
      if (event.error === "audio-capture") {
        opts.onError("no-mic");
        stopAll();
        return;
      }
      if (event.error === "network" || event.error === "language-not-supported" || !didStart) {
        void activateAudioFallback("network-or-unsupported");
      }
    };

    rec.onend = () => {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (stopped || fallbackActive) return;
      if (!didStart) {
        void activateAudioFallback("network-or-unsupported");
        return;
      }
      if (hadResultThisSession) {
        opts.onSegmentBreak();
      } else {
        consecutiveEmptyEnds += 1;
      }
      if (consecutiveEmptyEnds >= 12) {
        stopAll();
        return;
      }
      restartTimer = setTimeout(() => {
        if (!stopped && !fallbackActive) {
          try {
            startNativeSession();
          } catch {
            void activateAudioFallback("network-or-unsupported");
          }
        }
      }, 40);
    };

    try {
      rec.start();
    } catch {
      void activateAudioFallback("network-or-unsupported");
    }
  };

  // Start synchronously inside the click handler so Web Speech retains user-gesture activation.
  startNativeSession();

  return {
    stop: (stopOpts) => {
      if (fallbackActive && !stopOpts?.discard) flushFallbackChunk();
      stopAll(stopOpts?.discard);
    },
  };
}
