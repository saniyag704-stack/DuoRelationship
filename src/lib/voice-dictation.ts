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
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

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

function downsampleTo16kPcmWav(samples: Float32Array, sourceRate: number): Blob {
  const targetRate = 16000;
  const ratio = sourceRate / targetRate;
  const targetLength = Math.max(1, Math.round(samples.length / ratio));
  const buffer = new ArrayBuffer(44 + targetLength * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + targetLength * 2, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, targetLength * 2, true);

  let offset = 44;
  for (let i = 0; i < targetLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(samples.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += samples[j];
      count++;
    }
    const avg = count > 0 ? sum / count : (samples[start] ?? 0);
    const clamped = Math.max(-1, Math.min(1, avg));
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

export type VoiceSessionHandle = {
  stop: (opts?: { discard?: boolean }) => void;
};

export async function startVoiceDictation(opts: {
  lang: DictationLang;
  explicitPref: "auto" | DictationLang;
  onModeChange?: (mode: "browser" | "local") => void;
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
    if (recognition) {
      const rec = recognition;
      recognition = null;
      rec.onstart = null;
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
    opts.onStop();
  };

  // 1. Obtain microphone permission + stream up front so hardware/permission errors surface immediately.
  if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        opts.onError("no-mic");
      } else {
        opts.onError("denied");
      }
      stopAll();
      return { stop: () => undefined };
    }
  }

  if (stopped) {
    cleanupAudioGraph();
    return { stop: () => undefined };
  }

  // 2. Attach live mic level meter (and optional local PCM fallback recorder if SpeechRecognition fails).
  let fallbackActive = false;
  let nativeStarted = false;
  let speechChunks: Float32Array[] = [];
  let preWatchdogChunks: Float32Array[] = [];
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

  const postWavToLocalStt = async (wavBlob: Blob, mode: "interim" | "final"): Promise<string> => {
    const res = await fetch(`/__duo-stt?lang=${encodeURIComponent(sttLang)}&mode=${mode}`, {
      method: "POST",
      headers: { "Content-Type": "audio/wav" },
      body: wavBlob,
    });
    if (res.status === 404) {
      opts.onError("unsupported");
      stopAll();
      return "";
    }
    if (!res.ok) return "";
    const data = (await res.json()) as { text?: string };
    return (data.text ?? "").trim();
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
    if (captured.length < rate * 0.6) return;

    const mySeq = utteranceSeq;
    interimInFlight = true;
    lastInterimAt = Date.now();
    const wavBlob = downsampleTo16kPcmWav(captured, rate);

    uploadChain = uploadChain.then(async () => {
      try {
        const text = await postWavToLocalStt(wavBlob, "interim");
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
    speechChunks = [];
    hasVoiceInChunk = false;
    speechFrameStreak = 0;
    chunkStartAt = Date.now();
    lastInterimAt = 0;

    // Ignore ultra-short clicks (< 280ms)
    if (captured.length < rate * 0.28) return;
    const wavBlob = downsampleTo16kPcmWav(captured, rate);

    uploadChain = uploadChain.then(async () => {
      try {
        const text = await postWavToLocalStt(wavBlob, "final");
        if (utteranceSeq === expectedSeq) {
          utteranceSeq += 1;
        }
        if (text && !discarded) {
          opts.onFinalChunk(text);
        }
      } catch {
        // ignore transient network errors on local chunk
      }
    });
  };

  if (stream && typeof AudioContext !== "undefined") {
    try {
      audioCtx = new AudioContext();
      if (audioCtx.state === "suspended") {
        await audioCtx.resume().catch(() => undefined);
      }
      sourceNode = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      sourceNode.connect(analyser);

      // ScriptProcessor captures raw PCM cleanly across Chromium/Electron without extra worker files.
      processor = audioCtx.createScriptProcessor(4096, 1, 1);
      muteGain = audioCtx.createGain();
      muteGain.gain.value = 0;
      sourceNode.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(audioCtx.destination);

      processor.onaudioprocess = (ev) => {
        if (stopped) return;
        const inputData = ev.inputBuffer.getChannelData(0);

        if (!fallbackActive) {
          if (!nativeStarted) {
            preWatchdogChunks.push(new Float32Array(inputData));
            if (preWatchdogChunks.length > 20) preWatchdogChunks.shift();
          }
          return;
        }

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
        const ambientRms = ambientCount > 0 ? ambientSum / ambientCount : 0.006;
        const speechRmsThreshold = Math.max(0.014, ambientRms * 2.2);
        const isSpeechFrame = rms > speechRmsThreshold && peakAbs > 0.035;

        if (isSpeechFrame) {
          speechFrameStreak += 1;
          lastVoiceAt = now;
          if (speechFrameStreak >= 1) {
            hasVoiceInChunk = true;
          }
        } else {
          speechFrameStreak = 0;
        }

        if (hasVoiceInChunk || speechChunks.length < 4) {
          speechChunks.push(new Float32Array(inputData));
        }

        const elapsed = now - chunkStartAt;
        const silenceGap = now - lastVoiceAt;
        if (hasVoiceInChunk && ((silenceGap >= 1100 && elapsed >= 1200) || elapsed >= 9000)) {
          flushFallbackChunk();
        } else if (
          hasVoiceInChunk &&
          !interimInFlight &&
          now - lastInterimAt >= 550 &&
          elapsed >= 500
        ) {
          triggerInterimSnapshot();
        } else if (!hasVoiceInChunk && speechChunks.length > 6) {
          // Keep only a tiny pre-roll (~250ms) so opening syllables are not clipped
          speechChunks = speechChunks.slice(-3);
          chunkStartAt = now;
        }
      };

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
      // Audio meter/fallback optional if AudioContext is unavailable
    }
  }

  const activateLocalFallback = () => {
    if (stopped || fallbackActive) return;
    cleanupRecognition();
    if (!processor) {
      opts.onError("unsupported");
      stopAll();
      return;
    }
    try {
      window.sessionStorage?.setItem("duo_stt_preferred_mode", "local");
    } catch {
      // ignore storage errors
    }
    fallbackActive = true;
    speechChunks = preWatchdogChunks.length ? [...preWatchdogChunks] : [];
    preWatchdogChunks = [];
    // If pre-watchdog chunks already contain speech, mark voice active so nothing spoken early is dropped
    hasVoiceInChunk = speechChunks.some((chunk) => {
      let sq = 0;
      for (let i = 0; i < chunk.length; i++) sq += chunk[i] * chunk[i];
      return Math.sqrt(sq / chunk.length) > 0.014;
    });
    lastVoiceAt = Date.now();
    chunkStartAt = Date.now();
    lastInterimAt = 0;
    opts.onModeChange?.("local");
  };

  // 3. Try native Web Speech API first unless this browser session already fell back to local Whisper.
  let cachedLocalMode = false;
  try {
    cachedLocalMode = window.sessionStorage?.getItem("duo_stt_preferred_mode") === "local";
  } catch {
    // ignore
  }
  const SpeechCtor = cachedLocalMode ? null : getSpeechRecognitionCtor();
  if (!SpeechCtor) {
    activateLocalFallback();
    return {
      stop: (stopOpts) => {
        if (fallbackActive && !stopOpts?.discard) flushFallbackChunk();
        stopAll(stopOpts?.discard);
      },
    };
  }

  const recognitionLang =
    opts.explicitPref === "Hindi"
      ? "hi-IN"
      : opts.explicitPref === "English"
        ? "en-US"
        : opts.lang === "Hindi"
          ? "hi-IN"
          : "en-IN";

  let consecutiveEmptyEnds = 0;

  const startNativeSession = () => {
    if (stopped || fallbackActive) return;
    const rec = new SpeechCtor();
    recognition = rec;
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = recognitionLang;

    let didStart = false;
    let hadResultThisSession = false;

    if (watchdogTimer) clearTimeout(watchdogTimer);
    watchdogTimer = setTimeout(() => {
      if (!didStart && !stopped && !fallbackActive) {
        // Electron/WebView/Chromium without Google Speech key never fires onstart.
        activateLocalFallback();
      }
    }, 500);

    rec.onstart = () => {
      didStart = true;
      nativeStarted = true;
      preWatchdogChunks = [];
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      opts.onModeChange?.("browser");
    };

    rec.onresult = (event) => {
      if (stopped || fallbackActive) return;
      hadResultThisSession = true;
      consecutiveEmptyEnds = 0;
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const resItem = event.results[i];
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
        parts.push(chunk);
      }
      opts.onLiveTranscript(parts.join(" "));
    };

    rec.onerror = (event) => {
      if (stopped || fallbackActive) return;
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        if (stream && processor) {
          activateLocalFallback();
        } else {
          opts.onError("denied");
          stopAll();
        }
        return;
      }
      if (event.error === "audio-capture") {
        opts.onError("no-mic");
        stopAll();
        return;
      }
      if (event.error === "network" || event.error === "language-not-supported" || !didStart) {
        activateLocalFallback();
      }
    };

    rec.onend = () => {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      if (stopped || fallbackActive) return;
      if (!didStart) {
        activateLocalFallback();
        return;
      }
      if (hadResultThisSession) {
        opts.onSegmentBreak();
      } else {
        consecutiveEmptyEnds += 1;
      }
      if (consecutiveEmptyEnds >= 4) {
        stopAll();
        return;
      }
      restartTimer = setTimeout(() => {
        if (!stopped && !fallbackActive) {
          try {
            startNativeSession();
          } catch {
            activateLocalFallback();
          }
        }
      }, 250);
    };

    try {
      rec.start();
    } catch {
      activateLocalFallback();
    }
  };

  startNativeSession();

  return {
    stop: (stopOpts) => {
      if (fallbackActive && !stopOpts?.discard) flushFallbackChunk();
      stopAll(stopOpts?.discard);
    },
  };
}
