import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Heart,
  ImageUp,
  Loader2,
  Share2,
  ShieldAlert,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  analyzeCoupleConversation,
  cleanExtractedChatText,
  type DecodeLanguage,
  type DuoDecodeResult,
} from "@/lib/couple-analysis";
import { recordDecodeActivity } from "@/lib/duo-activity";
import { decodeChatWithServer } from "@/lib/decode-server";

type OcrWorker = Awaited<ReturnType<typeof import("tesseract.js").createWorker>>;

export const Route = createFileRoute("/decode")({
  head: () => ({
    meta: [
      { title: "Decode the Subtext — DUO" },
      {
        name: "description",
        content:
          "Paste a message or upload a chat screenshot for English/Hindi text extraction and a careful, psychology-informed communication read.",
      },
      { property: "og:title", content: "Decode the Subtext — DUO" },
      {
        property: "og:description",
        content: "Understand visible communication cues without pretending to read minds.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Decode,
});

const DEMO_SCREENSHOT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="470" viewBox="0 0 380 470">
      <rect width="380" height="470" fill="#0E1418"/>
      <rect x="0" y="0" width="380" height="54" fill="#182229"/>
      <text x="20" y="26" font-family="Arial" font-size="15" font-weight="600" fill="#F5F5F5">Jaan</text>
      <text x="20" y="42" font-family="Arial" font-size="10" fill="#8FA3AD">online</text>
      <rect x="14" y="72" rx="14" width="252" height="58" fill="#1F2C34"/>
      <text x="26" y="96" font-family="Arial" font-size="13" fill="#F5F5F5">Subah se 3 baar msg kiya,</text>
      <text x="26" y="116" font-family="Arial" font-size="13" fill="#F5F5F5">online hokar bhi reply nahi?</text>
      <rect x="108" y="144" rx="14" width="258" height="58" fill="#005C4B"/>
      <text x="120" y="168" font-family="Arial" font-size="13" fill="#F5F5F5">Yaar office mein urgent kaam</text>
      <text x="120" y="188" font-family="Arial" font-size="13" fill="#F5F5F5">aa gaya tha, abhi dekha.</text>
      <rect x="14" y="216" rx="14" width="268" height="58" fill="#1F2C34"/>
      <text x="26" y="240" font-family="Arial" font-size="13" fill="#F5F5F5">Hamesha kaam pehle aata hai.</text>
      <text x="26" y="260" font-family="Arial" font-size="13" fill="#F5F5F5">Chhodo rehne do, koi baat nahi.</text>
      <rect x="98" y="288" rx="14" width="268" height="58" fill="#005C4B"/>
      <text x="110" y="312" font-family="Arial" font-size="13" fill="#F5F5F5">Aisa bilkul nahi hai, bas 5 min</text>
      <text x="110" y="332" font-family="Arial" font-size="13" fill="#F5F5F5">baat kar lo, suno meri baat.</text>
    </svg>`,
  );

type PreparedScreenshot = {
  visionDataUrl: string;
  ocrDataUrl: string;
  width: number;
  height: number;
};

type OcrPageData = {
  text: string;
  blocks?: Array<{
    paragraphs?: Array<{
      lines?: Array<{
        text: string;
        confidence?: number;
        bbox?: { x0: number; y0: number; x1: number; y1: number };
      }>;
    }>;
  }> | null;
};

const CHROME_LINE_RE =
  /^(?:today|yesterday|online|typing\.{0,3}|last seen .*|messages and calls are end-to-end encrypted.*|type a message|message|ask meta ai.*|jaan|\d{1,2}[:.]\d{2}\s*(?:am|pm)?|\d{1,3}%|[45]g|lte|volte|[✓✔]{1,2})$/i;

function rasterizeForOcr(source: string): Promise<PreparedScreenshot> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const maxSize = 2200;
      const scale = Math.min(2, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
      const width = Math.max(1, Math.round(image.naturalWidth * scale));
      const height = Math.max(1, Math.round(image.naturalHeight * scale));

      const visionCanvas = document.createElement("canvas");
      visionCanvas.width = width;
      visionCanvas.height = height;
      const visionCtx = visionCanvas.getContext("2d");
      if (!visionCtx) {
        reject(new Error("Image canvas is unavailable"));
        return;
      }
      visionCtx.drawImage(image, 0, 0, width, height);
      const visionDataUrl = visionCanvas.toDataURL("image/png");

      // Enhance dark-mode or low-contrast WhatsApp/Instagram screenshots for Tesseract OCR
      const ocrCanvas = document.createElement("canvas");
      ocrCanvas.width = width;
      ocrCanvas.height = height;
      const ocrCtx = ocrCanvas.getContext("2d");
      if (!ocrCtx) {
        resolve({ visionDataUrl, ocrDataUrl: visionDataUrl, width, height });
        return;
      }
      ocrCtx.drawImage(visionCanvas, 0, 0);
      const imgData = ocrCtx.getImageData(0, 0, width, height);
      const data = imgData.data;

      let totalLum = 0;
      const stride = 16;
      let sampleCount = 0;
      for (let i = 0; i < data.length; i += 4 * stride) {
        totalLum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        sampleCount += 1;
      }
      const isDarkScreenshot = sampleCount > 0 && totalLum / sampleCount < 122;

      for (let i = 0; i < data.length; i += 4) {
        const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const oriented = isDarkScreenshot ? 255 - lum : lum;
        const contrasted = Math.max(0, Math.min(255, (oriented - 128) * 1.38 + 128));
        data[i] = contrasted;
        data[i + 1] = contrasted;
        data[i + 2] = contrasted;
      }
      ocrCtx.putImageData(imgData, 0, 0);
      resolve({
        visionDataUrl,
        ocrDataUrl: ocrCanvas.toDataURL("image/png"),
        width,
        height,
      });
    };
    image.onerror = () => reject(new Error("Image could not be decoded"));
    image.src = source;
  });
}

function extractChatFromOcrPage(page: OcrPageData, width: number, height: number): string {
  const rawLines: Array<{ text: string; x0: number; y0: number; x1: number; y1: number }> = [];

  for (const block of page.blocks ?? []) {
    for (const para of block.paragraphs ?? []) {
      for (const line of para.lines ?? []) {
        if (!line.bbox) continue;
        const { x0, y0, x1, y1 } = line.bbox;
        // Skip status bar & composer bar regions on phone screenshots
        if (height > 260 && (y0 < height * 0.045 || y1 > height * 0.94)) continue;

        const cleanedLine = cleanExtractedChatText(line.text);
        if (!cleanedLine || CHROME_LINE_RE.test(cleanedLine)) continue;
        // Skip contact header chrome lines near very top of screenshot
        if (height > 260 && y0 < height * 0.12 && cleanedLine.split(/\s+/).length <= 3) continue;

        rawLines.push({ text: cleanedLine, x0, y0, x1, y1 });
      }
    }
  }

  if (rawLines.length === 0) {
    return cleanExtractedChatText(page.text);
  }

  rawLines.sort((a, b) => a.y0 - b.y0);

  const grouped: Array<{
    side: "partner" | "you" | "unknown";
    lines: string[];
    y1: number;
    lineH: number;
  }> = [];
  for (const line of rawLines) {
    const center = (line.x0 + line.x1) / 2;
    const isLeftBubble = line.x0 < width * 0.26 && center < width * 0.56;
    const isRightBubble = line.x1 > width * 0.68 && line.x0 > width * 0.16;
    const side: "partner" | "you" | "unknown" = isLeftBubble
      ? "partner"
      : isRightBubble
        ? "you"
        : "unknown";
    const lineH = Math.max(12, line.y1 - line.y0);
    const prev = grouped[grouped.length - 1];

    if (
      prev &&
      prev.side === side &&
      side !== "unknown" &&
      line.y0 - prev.y1 <= Math.max(prev.lineH, lineH) * 1.75
    ) {
      prev.lines.push(line.text);
      prev.y1 = line.y1;
    } else {
      grouped.push({ side, lines: [line.text], y1: line.y1, lineH });
    }
  }

  const hasBothSides =
    grouped.some((g) => g.side === "partner") && grouped.some((g) => g.side === "you");

  return grouped
    .map((g) => {
      const msg = g.lines.join(" ").replace(/\s+/g, " ").trim();
      if (!hasBothSides || g.side === "unknown") return msg;
      return `${g.side === "partner" ? "Partner" : "You"}: ${msg}`;
    })
    .filter((line) => line.length >= 2)
    .join("\n")
    .trim();
}

const LANGUAGE_BADGE: Record<DecodeLanguage, string> = {
  hinglish: "Hinglish",
  english: "English",
  hindi: "Hindi",
};

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function downloadVibeCardPng(result: DuoDecodeResult) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    toast.error("Card download is unavailable in this browser.");
    return;
  }

  const bg = ctx.createRadialGradient(540, 260, 40, 540, 540, 760);
  bg.addColorStop(0, "#1D1810");
  bg.addColorStop(0.55, "#0E0D0D");
  bg.addColorStop(1, "#080808");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1080);

  ctx.strokeStyle = "rgba(241, 229, 172, 0.38)";
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, 984, 984);

  ctx.fillStyle = "#F1E5AC";
  ctx.font = "600 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("DUO  •  COUPLE VIBE CARD", 96, 128);

  if (result.takeaway_or_card.meta) {
    ctx.fillStyle = "rgba(241, 229, 172, 0.78)";
    ctx.font = "500 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(result.takeaway_or_card.meta.toUpperCase(), 96, 180);
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "300 44px Georgia, serif";
  const quoteLines = wrapCanvasText(ctx, result.takeaway_or_card.body, 888);
  let y = 370;
  for (const line of quoteLines.slice(0, 6)) {
    ctx.fillText(line, 96, y);
    y += 66;
  }

  ctx.strokeStyle = "rgba(241, 229, 172, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 820);
  ctx.lineTo(984, 820);
  ctx.stroke();

  ctx.fillStyle = "#F1E5AC";
  ctx.font = "600 26px system-ui, -apple-system, sans-serif";
  ctx.fillText(
    `${result.visual_meter.left_label}: ${result.visual_meter.left_pct}%   •   ${result.visual_meter.right_label}: ${result.visual_meter.right_pct}%`,
    96,
    884,
  );

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.font = "400 20px system-ui, -apple-system, sans-serif";
  ctx.fillText(result.takeaway_or_card.title, 96, 944);

  const link = document.createElement("a");
  link.download = "duo-vibe-card.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
  toast.success("Vibe Card downloaded as PNG.");
}

function Decode() {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<DuoDecodeResult | null>(null);
  const [thumb, setThumb] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isOcr, setIsOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("Preparing screenshot…");
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ocrRunId = useRef(0);
  const decodeRunId = useRef(0);
  const ocrWorkerRef = useRef<OcrWorker | null>(null);

  useEffect(() => {
    const workerRef = ocrWorkerRef;
    const ocrIdRef = ocrRunId;
    const decodeIdRef = decodeRunId;
    return () => {
      ocrIdRef.current += 1;
      decodeIdRef.current += 1;
      void workerRef.current?.terminate();
    };
  }, []);

  const runOcr = async (src: string, name: string) => {
    const runId = ++ocrRunId.current;
    void ocrWorkerRef.current?.terminate();
    ocrWorkerRef.current = null;
    setThumb(src);
    setFileName(name);
    setAnalysis(null);
    setAnalysisError(null);
    setOcrError(null);
    setText("");
    setIsOcr(true);
    setOcrProgress(0);
    setOcrStatus("Loading English + Hindi text recognition…");

    let worker: OcrWorker | null = null;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker(["eng", "hin"], 1, {
        logger: (message) => {
          if (runId !== ocrRunId.current) return;
          if (message.status === "recognizing text") {
            setOcrStatus("Reading visible text…");
            setOcrProgress(Math.round(message.progress * 100));
          } else if (message.status === "loading language traineddata") {
            setOcrStatus("Preparing English + Hindi recognition…");
          }
        },
      });
      if (runId !== ocrRunId.current) return;
      ocrWorkerRef.current = worker;

      const prepared = await rasterizeForOcr(src);
      const result = await worker.recognize(prepared.ocrDataUrl, {}, { text: true, blocks: true });
      if (runId !== ocrRunId.current) return;
      const extractedText = extractChatFromOcrPage(
        result.data as OcrPageData,
        prepared.width,
        prepared.height,
      );
      if (extractedText.length < 3) {
        setOcrError(
          "I couldn’t read enough text in this image. Try a clearer screenshot or paste the messages manually.",
        );
      } else {
        setText(extractedText);
      }
    } catch (error) {
      console.error("DUO screenshot OCR failed", error);
      if (runId === ocrRunId.current) {
        setOcrError(
          "Text recognition couldn’t start. Paste the visible messages manually and I can still analyze them.",
        );
      }
    } finally {
      if (worker) {
        if (ocrWorkerRef.current === worker) ocrWorkerRef.current = null;
        await worker.terminate().catch(() => undefined);
      }
      if (runId === ocrRunId.current) setIsOcr(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setOcrError("Please choose an image screenshot.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setOcrError(
        "This image is over 12 MB. Choose a smaller screenshot for faster on-device reading.",
      );
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") void runOcr(reader.result, file.name);
    };
    reader.onerror = () => setOcrError("This image couldn’t be opened. Try another screenshot.");
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const analyze = async () => {
    const value = text.trim();
    if (isOcr || isAnalyzing) return;
    if (value.length < 3 && !thumb) {
      setAnalysisError(
        "Paste a few messages or upload a chat screenshot first so DUO can read the vibe.",
      );
      setAnalysis(null);
      return;
    }

    const runId = ++decodeRunId.current;
    setAnalysisError(null);
    setAnalysis(null);
    setCopiedReply(false);
    setCopiedCard(false);
    setIsAnalyzing(true);

    try {
      let imageDataUrl: string | undefined;
      if (thumb) {
        try {
          imageDataUrl = thumb.startsWith("data:image/svg")
            ? (await rasterizeForOcr(thumb)).visionDataUrl
            : thumb;
        } catch {
          imageDataUrl = undefined;
        }
      }

      const response = await decodeChatWithServer({
        data: {
          text: value,
          imageDataUrl,
        },
      });
      if (runId !== decodeRunId.current) return;
      setAnalysis(response.result);
      recordDecodeActivity(response.result);
    } catch {
      if (runId !== decodeRunId.current) return;
      const fallbackText =
        value.length >= 3 ? value : "Sorry, let's talk calmly and fix this together.";
      const fallbackResult = analyzeCoupleConversation(fallbackText);
      setAnalysis(fallbackResult);
      recordDecodeActivity(fallbackResult);
    } finally {
      if (runId === decodeRunId.current) {
        setIsAnalyzing(false);
      }
    }
  };

  const handleCopyText = async (content: string, which: "reply" | "card") => {
    try {
      await navigator.clipboard.writeText(content);
      if (which === "reply") {
        setCopiedReply(true);
        setTimeout(() => setCopiedReply(false), 1800);
        toast.success("Next Move Reply copied.");
      } else {
        setCopiedCard(true);
        setTimeout(() => setCopiedCard(false), 1800);
        toast.success("Vibe Card text copied.");
      }
    } catch {
      toast.error("Couldn't access clipboard—select and copy manually.");
    }
  };

  const handleShareCard = async (result: DuoDecodeResult) => {
    const shareText = `${result.takeaway_or_card.title}\n${result.takeaway_or_card.body}\n— ${result.takeaway_or_card.meta ?? "DUO"}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: result.takeaway_or_card.title,
          text: shareText,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }
    await handleCopyText(shareText, "card");
  };

  const clearImage = () => {
    ocrRunId.current += 1;
    void ocrWorkerRef.current?.terminate();
    ocrWorkerRef.current = null;
    setThumb(null);
    setFileName(null);
    setIsOcr(false);
    setOcrProgress(0);
    setOcrError(null);
  };

  const reset = () => {
    decodeRunId.current += 1;
    clearImage();
    setText("");
    setIsAnalyzing(false);
    setAnalysis(null);
    setAnalysisError(null);
    setCopiedReply(false);
    setCopiedCard(false);
  };

  return (
    <AppShell>
      <div className="mt-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-xs font-medium text-gold">
          <span aria-hidden>💬</span>
          <span>Couple Chat Decoder · ❤️ Love or ⚡ Tension</span>
        </div>
        <h1 className="mt-3 text-2xl font-display font-light tracking-wide">
          Understand Your Chat Vibe <span aria-hidden>🫶</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Paste any chat or upload a screenshot — DUO reads the mood, feelings &amp; best next
          reply.
        </p>
      </div>

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleImageUpload}
        className="hidden"
      />

      <div className="mt-6 card-surface p-4">
        {thumb && (
          <div className="mb-3 flex items-center gap-3 animate-fade-in">
            <div className="relative shrink-0">
              <img
                src={thumb}
                alt="Uploaded chat screenshot preview"
                className="w-16 h-16 rounded-2xl object-cover border border-white/10"
              />
              <button
                type="button"
                onClick={clearImage}
                aria-label="Remove screenshot"
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-gold text-black flex items-center justify-center active:scale-90 transition touch-manipulation"
              >
                <X size={12} strokeWidth={3} />
              </button>
            </div>
            <div className="min-w-0 text-[11px] leading-tight">
              {isOcr ? (
                <div className="min-w-0 flex-1">
                  <p className="inline-flex items-center gap-2 text-gold">
                    <Loader2 size={12} className="animate-spin" />
                    {ocrStatus} {ocrProgress > 0 ? `${ocrProgress}%` : ""}
                  </p>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gold transition-all"
                      style={{ width: `${ocrProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-emerald-300 bg-emerald-400/10 border border-emerald-400/30">
                  ✓ Screenshot read on this device
                </span>
              )}
              <p className="mt-1 truncate text-muted-foreground">{fileName}</p>
            </div>
          </div>
        )}
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAnalysis(null);
            setAnalysisError(null);
          }}
          rows={5}
          placeholder="Paste the messages here, or upload a screenshot to extract its visible text…"
          className="w-full bg-transparent resize-none text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
        />
        <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-gold active:scale-95 transition touch-manipulation"
            >
              <ImageUp size={14} />
              Upload Screenshot
            </button>
            <button
              type="button"
              onClick={() => runOcr(DEMO_SCREENSHOT, "whatsapp-fight-demo.png")}
              className="flex items-center gap-1 text-xs text-gold/80 hover:text-gold active:scale-95 transition touch-manipulation"
            >
              <Zap size={12} />
              Try Demo Screenshot
            </button>
          </div>
          <span className="text-[10px] text-muted-foreground/70 shrink-0">{text.length} chars</span>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Screenshot text is recognized in your browser. Check the extracted text and correct OCR
          mistakes before analyzing.
        </p>
      </div>

      {ocrError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-relaxed text-amber-100/90"
        >
          {ocrError}
        </p>
      )}

      <button
        onClick={() => void analyze()}
        disabled={isAnalyzing || isOcr}
        className="mt-5 w-full py-4 rounded-2xl bg-gold text-black font-semibold tracking-wide gold-glow disabled:opacity-70 transition active:scale-[0.98] touch-manipulation"
      >
        {isOcr ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 size={16} className="animate-spin" />
            Reading Screenshot…
          </span>
        ) : isAnalyzing ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 size={16} className="animate-spin" />
            Reading the emotional vibe…
          </span>
        ) : thumb ? (
          "Decode Screenshot & Vibe"
        ) : (
          "Decode Chat Vibe"
        )}
      </button>

      {analysisError && (
        <p role="alert" className="mt-3 text-center text-xs text-amber-100/90">
          {analysisError}
        </p>
      )}

      {analysis && !isAnalyzing && (
        <div className="mt-6 space-y-5 animate-fade-in">
          {/* Auto-detected Mood + Language Mirroring Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={
                analysis.detected_mood === "happy_connection"
                  ? "inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/10 px-3 py-1 text-[11px] font-medium text-gold"
                  : "inline-flex items-center gap-1.5 rounded-full border border-rose-300/35 bg-rose-300/10 px-3 py-1 text-[11px] font-medium text-rose-200"
              }
            >
              {analysis.detected_mood === "happy_connection" ? (
                <>
                  <Heart size={12} className="fill-current" />
                  Warm Connection Detected
                </>
              ) : (
                <>
                  <ShieldAlert size={12} />
                  Tension / Hurt Detected
                </>
              )}
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-muted-foreground">
              Language: {LANGUAGE_BADGE[analysis.detected_language]}
            </span>
          </div>

          {/* Section 1: Visual Balance Bar OR Warmth & Closeness Meter */}
          <div className="card-surface p-5">
            <p className="text-xs uppercase tracking-[0.25em] text-gold">
              {analysis.detected_mood === "happy_connection"
                ? "Warmth & Closeness Meter"
                : "Visual Balance Bar"}
            </p>
            <h2 className="mt-2.5 text-lg sm:text-xl font-display font-light leading-snug text-foreground">
              {analysis.visual_meter.headline}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground">
              {analysis.visual_meter.subline}
            </p>

            <div className="mt-5 space-y-3.5">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-foreground/85">{analysis.visual_meter.left_label}</span>
                  <span className="font-mono text-foreground/90">
                    {analysis.visual_meter.left_pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={
                      analysis.detected_mood === "happy_connection"
                        ? "h-full rounded-full bg-gradient-to-r from-amber-300 via-gold to-amber-100 transition-all duration-700"
                        : "h-full rounded-full bg-gradient-to-r from-rose-400 to-amber-300 transition-all duration-700"
                    }
                    style={{ width: `${analysis.visual_meter.left_pct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-foreground/85">{analysis.visual_meter.right_label}</span>
                  <span className="font-mono text-gold">{analysis.visual_meter.right_pct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={
                      analysis.detected_mood === "happy_connection"
                        ? "h-full rounded-full bg-gradient-to-r from-rose-300 via-rose-200 to-gold transition-all duration-700"
                        : "h-full rounded-full bg-gradient-to-r from-gold/80 to-gold transition-all duration-700"
                    }
                    style={{ width: `${analysis.visual_meter.right_pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Emotional Mirror OR Hidden Gem in Chat */}
          <div className="card-surface p-5">
            <p className="text-xs uppercase tracking-[0.25em] text-gold mb-2">
              {analysis.core_insight_title}
            </p>
            <p className="text-sm sm:text-[15px] leading-relaxed text-foreground/90">
              {analysis.core_insight_body}
            </p>
          </div>

          {/* Section 3: Guidance Box (The Trap OR Next Spark Idea) */}
          <div
            className={
              analysis.guidance_box.type === "trap"
                ? "rounded-2xl border border-rose-300/25 bg-rose-300/5 p-5"
                : "rounded-2xl border border-gold/30 bg-gold/10 p-5"
            }
          >
            <div className="flex items-center gap-2 mb-2">
              {analysis.guidance_box.type === "trap" ? (
                <ShieldAlert size={15} className="text-rose-200 shrink-0" />
              ) : (
                <Sparkles size={15} className="text-gold shrink-0" />
              )}
              <p
                className={
                  analysis.guidance_box.type === "trap"
                    ? "text-xs uppercase tracking-[0.25em] text-rose-200"
                    : "text-xs uppercase tracking-[0.25em] text-gold"
                }
              >
                {analysis.guidance_box.title}
              </p>
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">
              {analysis.guidance_box.body}
            </p>
          </div>

          {/* Section 4: Next Move Reply + Copy */}
          <div className="rounded-2xl border border-gold/25 bg-gold/5 p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs uppercase tracking-[0.25em] text-gold">
                {analysis.next_move.label}
              </p>
              <button
                type="button"
                onClick={() => void handleCopyText(analysis.next_move.message, "reply")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gold/30 bg-black/30 px-2.5 py-1 text-[11px] font-medium text-gold hover:bg-gold/15 transition touch-manipulation"
              >
                {copiedReply ? <Check size={12} /> : <Copy size={12} />}
                {copiedReply ? "Copied" : "Copy Reply"}
              </button>
            </div>
            <div className="mt-3 rounded-xl border border-gold/15 bg-black/30 p-3.5">
              <p className="text-sm sm:text-[15px] leading-relaxed text-foreground">
                “{analysis.next_move.message}”
              </p>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
              {analysis.next_move.reason}
            </p>
          </div>

          {/* Section 5: Relationship Takeaway OR Shareable Vibe Card */}
          {analysis.takeaway_or_card.type === "vibe_card" ? (
            <div className="rounded-2xl border border-gold/40 bg-gradient-to-br from-[#19150E] via-[#0D0C0C] to-[#1A1115] p-6 gold-glow">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs uppercase tracking-[0.25em] text-gold">
                  {analysis.takeaway_or_card.title}
                </p>
                {analysis.takeaway_or_card.meta && (
                  <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[10px] font-medium text-gold">
                    {analysis.takeaway_or_card.meta}
                  </span>
                )}
              </div>

              <blockquote className="mt-4 text-lg font-display font-light leading-relaxed text-foreground">
                {analysis.takeaway_or_card.body}
              </blockquote>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyText(
                      `${analysis.takeaway_or_card.body} — ${analysis.takeaway_or_card.meta ?? "DUO"}`,
                      "card",
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold/30 bg-black/40 px-3.5 py-2 text-xs font-medium text-gold hover:bg-gold/15 transition touch-manipulation"
                >
                  {copiedCard ? <Check size={13} /> : <Copy size={13} />}
                  {copiedCard ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareCard(analysis)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold/30 bg-black/40 px-3.5 py-2 text-xs font-medium text-gold hover:bg-gold/15 transition touch-manipulation"
                >
                  <Share2 size={13} />
                  Share
                </button>
                <button
                  type="button"
                  onClick={() => downloadVibeCardPng(analysis)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gold px-3.5 py-2 text-xs font-semibold text-black hover:bg-gold/90 transition touch-manipulation"
                >
                  <Download size={13} />
                  Download PNG
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="card-surface p-5">
                <p className="text-xs uppercase tracking-[0.25em] text-gold mb-2">
                  {analysis.takeaway_or_card.title}
                </p>
                <p className="text-sm leading-relaxed text-foreground/90">
                  {analysis.takeaway_or_card.body}
                </p>
              </div>

              <button
                onClick={() =>
                  navigate({ to: "/rizz", search: { intensity: "deep", style: "mature" } })
                }
                className="w-full py-4 rounded-2xl bg-gold text-black font-semibold tracking-wide gold-glow transition active:scale-[0.98] inline-flex items-center justify-center gap-2 touch-manipulation"
              >
                <Sparkles size={16} />
                Fix This in Apology Rizz ⚡
              </button>
            </div>
          )}

          {analysis.safety_note && (
            <p
              role="note"
              className="rounded-xl border border-rose-300/25 bg-rose-300/5 p-4 text-sm leading-relaxed text-rose-100/90"
            >
              {analysis.safety_note}
            </p>
          )}

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            This is a relationship reflection, not a clinical diagnosis. OCR can misread words, and
            one snippet never holds the whole story between two people.
          </p>

          <button
            onClick={reset}
            className="w-full text-center text-xs text-muted-foreground hover:text-gold transition underline underline-offset-4"
          >
            Clear & Analyze Another Chat
          </button>
        </div>
      )}
    </AppShell>
  );
}
