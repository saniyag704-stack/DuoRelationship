import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Link2,
  Copy,
  Eye,
  Music,
  Play,
  Pause,
  X,
  Clock,
  Headphones,
  ImagePlus,
  Trash2,
  Upload,
  Check,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildCardUrl,
  buildShareInviteMessage,
  buildStoredCardUrl,
  type DuoMediaType,
} from "@/lib/duo-link";
import { getShareOrigin } from "@/lib/share-origin";
import {
  encodeFileForPreviewDataUrl,
  encodeGalleryImagesForLink,
  isAudioFile,
  isImageFile,
  isVideoFile,
  persistDuoFile,
} from "@/lib/duo-upload";
import { createDuoCard, finalizeDuoCard } from "@/lib/duo-media.functions";
import { saveFirebaseDuoCard } from "@/lib/duo-firebase";
import {
  CUSTOM_UPLOAD_FALLBACK_SONG,
  SONG_LIBRARY,
  SONG_LIST,
  splitDuoGalleryMedia,
  type SongAsset,
  type SongId,
} from "@/lib/duo-assets";

type Props = { message: string; onLinkReady?: (link: string) => void };

const LOADER_LINE = "Encoding music & rendering photo card...";

type PresetKey = SongId;

type TrackPreset = SongAsset & { key: SongId };

const TRACK_PRESETS: TrackPreset[] = SONG_LIST.map((s) => ({ ...s, key: s.id }));

export type Track =
  | { kind: "preset"; key: PresetKey; name: string; url: string; freqs: [number, number, number] }
  | { kind: "custom"; url: string; name: string };

export { TRACK_PRESETS };
export type { PresetKey };

type MemoryItem = { preview: string; file: File; type: DuoMediaType };

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${String(d).padStart(2, "0")}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m`;
}

export function DuoCard({ message, onLinkReady }: Props) {
  const [phase, setPhase] = useState<"idle" | "loading" | "ready">("idle");
  const [linkId, setLinkId] = useState<string>("");
  const [expiresAt, setExpiresAt] = useState<number>(0);
  const [showPartner, setShowPartner] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [uploadedImageUrls, setUploadedImageUrls] = useState<string[]>([]);
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const [sharedMedia, setSharedMedia] = useState<{ url: string; type: DuoMediaType } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [backupSongId, setBackupSongId] = useState<SongId>(CUSTOM_UPLOAD_FALLBACK_SONG);
  const [customStaticFallbackName, setCustomStaticFallbackName] = useState<string | null>(null);
  const [auditionKey, setAuditionKey] = useState<string | null>(null);
  const auditionAudioRef = useRef<HTMLAudioElement | null>(null);
  const [track, setTrack] = useState<Track>({
    kind: "preset",
    key: "lofi",
    name: SONG_LIBRARY.lofi.name,
    url: SONG_LIBRARY.lofi.url,
    freqs: SONG_LIBRARY.lofi.freqs,
  });
  const fileRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLInputElement | null>(null);

  const [fallbackLink, setFallbackLink] = useState<string>("");
  const [loaderStatus, setLoaderStatus] = useState<string>(LOADER_LINE);
  const [origin, setOrigin] = useState<string>("");
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") setOrigin(getShareOrigin(window.location.origin));
  }, []);

  const stopAudition = () => {
    if (auditionAudioRef.current) {
      auditionAudioRef.current.pause();
      auditionAudioRef.current.currentTime = 0;
    }
    setAuditionKey(null);
  };

  useEffect(() => {
    const el = auditionAudioRef.current;
    return () => {
      el?.pause();
    };
  }, []);

  const toggleAudition = async (key: string, url: string) => {
    const el = auditionAudioRef.current;
    if (!el) return;
    if (auditionKey === key) {
      stopAudition();
      return;
    }
    try {
      el.pause();
      el.src = url;
      el.currentTime = 0;
      el.volume = 0.85;
      el.load();
      setAuditionKey(key);
      await el.play();
    } catch {
      setAuditionKey(null);
      toast.error("Tap again to preview this song");
    }
  };

  const link = useMemo(() => {
    if (fallbackLink) return fallbackLink;
    if (!linkId) return "";
    return buildStoredCardUrl(origin || "", linkId);
  }, [linkId, origin, fallbackLink]);

  useEffect(() => {
    onLinkReady?.(link);
  }, [link, onLinkReady]);

  useEffect(() => {
    setPhase((prev) => (prev === "ready" ? "idle" : prev));
    setLinkId("");
    setFallbackLink("");
    setShowSuccess(false);
  }, [memories, track, message, backupSongId]);

  const shareSummary = useMemo(() => {
    const parts: string[] = [];
    if (uploadedImageUrls.length > 0) {
      parts.push(
        `${uploadedImageUrls.length} ${uploadedImageUrls.length === 1 ? "Photo" : "Photos"}`,
      );
    }
    if (customStaticFallbackName && track.kind === "custom") {
      parts.push(`${track.name} (partner hears ${customStaticFallbackName})`);
    } else {
      parts.push(track.name);
    }
    return `Private DUO Card · ${parts.join(" · ")}`;
  }, [uploadedImageUrls.length, track.name, track.kind, customStaticFallbackName]);

  const shareTo = async (platform: "WhatsApp" | "Instagram" | "Snapchat") => {
    if (!link) return;
    const text = buildShareInviteMessage(link);
    try {
      await navigator.clipboard.writeText(platform === "WhatsApp" ? link : text);
    } catch {
      /* noop */
    }
    if (platform === "WhatsApp") {
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      if (waUrl.length <= 7600) {
        toast.success("Invite copied! Opening WhatsApp...");
        window.open(waUrl, "_blank", "noopener,noreferrer");
      } else {
        toast.success("Card invite copied! Paste it directly in WhatsApp chat.");
        window.open("https://api.whatsapp.com/send", "_blank", "noopener,noreferrer");
      }
      return;
    }
    toast.success(`Invite copied! Opening ${platform}...`);
    const url =
      platform === "Instagram" ? "https://instagram.com/direct/inbox/" : "https://www.snapchat.com";
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const addMemories = (files: FileList | null) => {
    if (!files) return;
    const items: MemoryItem[] = Array.from(files)
      .filter((f) => isImageFile(f) || isVideoFile(f))
      .slice(0, 6 - memories.length)
      .map((f) => ({
        preview: URL.createObjectURL(f),
        file: f,
        type: isVideoFile(f) ? ("video" as const) : ("image" as const),
      }));
    if (items.length === 0) return;
    setMemories((m) => [...m, ...items].slice(0, 6));
    toast.success(`${items.length} memor${items.length > 1 ? "ies" : "y"} added`);
  };

  const removeMemory = (i: number) => {
    setMemories((m) => m.filter((_, idx) => idx !== i));
  };

  const pickPreset = (p: TrackPreset) => {
    stopAudition();
    setBackupSongId(p.key);
    setCustomStaticFallbackName(null);
    setTrack({ kind: "preset", key: p.key, name: p.name, url: p.url, freqs: p.freqs });
    setAudioFile(null);
    toast.success(`Track set: ${p.name}`);
  };

  const onAudioPick = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!isAudioFile(f)) {
      toast.error("Please pick an audio file (MP3, WAV, M4A, AAC)");
      return;
    }
    stopAudition();
    const url = URL.createObjectURL(f);
    const name = f.name.replace(/\.[^.]+$/, "");
    setAudioFile(f);
    setTrack({ kind: "custom", url, name });
    toast.success(`Your track "${name}" is ready`);
  };

  const createCard = async () => {
    if (phase === "loading") return;
    stopAudition();
    setPhase("loading");
    setLoaderStatus(LOADER_LINE);
    setUploadError(null);
    const startedAt = Date.now();
    try {
      const cardId = crypto.randomUUID();
      const expiry = Date.now() + 7 * 86400000;
      const songId = track.kind === "preset" ? track.key : backupSongId;

      try {
        const imageMemories = memories.filter((m) => m.type === "image");
        const firstVideo = memories.find((m) => m.type === "video") ?? null;
        const saved = await saveFirebaseDuoCard({
          cardId,
          message,
          expiresAt: expiry,
          presetKey: songId,
          imageFiles: imageMemories.map((m) => m.file),
          audioFile: track.kind === "custom" ? audioFile : null,
          audioName: track.kind === "custom" ? track.name : null,
          videoFile: firstVideo?.file ?? null,
          onProgress: (status) => setLoaderStatus(status),
        });

        setUploadedImageUrls(saved.imageUrls);
        setUploadedAudioUrl(saved.audioUrl);
        setSharedMedia(saved.videoUrl ? { url: saved.videoUrl, type: "video" } : null);
        setCustomStaticFallbackName(
          saved.audioTooLarge && track.kind === "custom" ? SONG_LIBRARY[songId].name : null,
        );

        const remainingDelay = Math.max(0, 900 - (Date.now() - startedAt));
        if (remainingDelay)
          await new Promise((resolve) => window.setTimeout(resolve, remainingDelay));
        setFallbackLink("");
        setLinkId(cardId);
        setExpiresAt(expiry);
        setPhase("ready");
        setShowSuccess(true);
        toast.success(
          saved.audioTooLarge
            ? `✨ DUO Card ready! (Audio >15 MB uses ${SONG_LIBRARY[songId].name} on share links.)`
            : "✨ DUO Peace Card Created Successfully!",
        );
        return;
      } catch (firebaseErr) {
        console.warn("Firebase card save failed, trying Supabase/portable link", firebaseErr);
      }

      const { uploadToken } = await createDuoCard({
        data: {
          cardId,
          message,
          expiresAt: expiry,
          imageUrls: [],
          presetKey: songId,
          mediaUrl: null,
          mediaType: null,
          audioUrl: null,
          audioName: null,
        },
      });
      const uploaded = await Promise.all(
        memories.map(async (memory, index) => {
          const extension =
            memory.file.name
              .split(".")
              .pop()
              ?.replace(/[^a-z0-9]/gi, "") || (memory.type === "video" ? "mp4" : "jpg");
          const path = `${cardId}/${index}-${crypto.randomUUID()}.${extension}`;
          const persisted = await persistDuoFile(
            memory.file,
            path,
            memory.preview,
            cardId,
            uploadToken,
            expiry,
          );
          return { ...persisted, type: memory.type };
        }),
      );

      const { imageUrls: finalImages, video: primaryMedia } = splitDuoGalleryMedia(uploaded);
      setUploadedImageUrls(finalImages);
      setSharedMedia(primaryMedia);

      let persistentAudioUrl: string | null = null;
      let persistentAudioName: string | null = null;
      if (track.kind === "custom" && audioFile) {
        const extension =
          audioFile.name
            .split(".")
            .pop()
            ?.replace(/[^a-z0-9]/gi, "") || "mp3";
        const fallbackTrack = SONG_LIBRARY[songId];
        const persistedAudio = await persistDuoFile(
          audioFile,
          `${cardId}/audio-${crypto.randomUUID()}.${extension}`,
          fallbackTrack.url,
          cardId,
          uploadToken,
          expiry,
        );
        persistentAudioUrl = persistedAudio.url;
        persistentAudioName = track.name;
        if (persistedAudio.usedFallback) {
          persistentAudioName = `${fallbackTrack.name} · upload fallback`;
          setCustomStaticFallbackName(fallbackTrack.name);
        } else {
          setCustomStaticFallbackName(null);
        }
      } else {
        setCustomStaticFallbackName(null);
      }
      setUploadedAudioUrl(persistentAudioUrl);

      await finalizeDuoCard({
        data: {
          cardId,
          message,
          expiresAt: expiry,
          imageUrls: finalImages,
          presetKey: songId,
          mediaUrl: primaryMedia?.url ?? null,
          mediaType: primaryMedia?.type ?? null,
          audioUrl: persistentAudioUrl,
          audioName: persistentAudioName ?? (track.kind === "preset" ? track.name : null),
          uploadToken,
        },
      });

      const remainingDelay = Math.max(0, 1200 - (Date.now() - startedAt));
      if (remainingDelay)
        await new Promise((resolve) => window.setTimeout(resolve, remainingDelay));
      setFallbackLink("");
      setLinkId(cardId);
      setExpiresAt(expiry);
      setPhase("ready");
      setShowSuccess(true);
      toast.success("✨ DUO Peace Card Created Successfully!");
    } catch (error) {
      console.warn("Using direct portable card link with user memories", error);
      const expiry = Date.now() + 7 * 86400000;
      const songId = track.kind === "preset" ? track.key : backupSongId;
      const fallbackPreset = SONG_LIBRARY[songId];

      const imageMemories = memories.filter((m) => m.type === "image");
      const firstVideo = memories.find((m) => m.type === "video") ?? null;

      const [photoTokens, previewUrls] = await Promise.all([
        encodeGalleryImagesForLink(imageMemories.map((m) => m.file)),
        Promise.all(
          imageMemories.map(async (m) => {
            try {
              return await encodeFileForPreviewDataUrl(m.file);
            } catch {
              return m.preview;
            }
          }),
        ),
      ]);

      const resolvedOrigin =
        origin || (typeof window !== "undefined" ? window.location.origin : "");
      setFallbackLink(
        buildCardUrl({
          origin: resolvedOrigin,
          songId,
          photoTokens,
          customAudioName: track.kind === "custom" ? track.name : null,
          message,
          expiresAt: expiry,
        }),
      );
      setUploadedImageUrls(previewUrls);
      setUploadedAudioUrl(track.kind === "custom" ? track.url : null);
      setCustomStaticFallbackName(track.kind === "custom" ? fallbackPreset.name : null);
      setSharedMedia(firstVideo ? { url: firstVideo.preview, type: "video" } : null);
      setExpiresAt(expiry);
      setPhase("ready");
      setShowSuccess(true);
      setUploadError(null);
      if (track.kind === "custom") {
        toast.success(
          `✨ Card ready! Partner's link plays ${fallbackPreset.name} (uploaded MP3 previews on this device).`,
        );
      } else if (imageMemories.length > 0) {
        toast.success("✨ DUO Card ready with your selected photos & song!");
      } else {
        toast.success("✨ DUO Card ready with your message & selected song!");
      }
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Private link copied");
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div className="mt-6">
      {/* Gallery Memories picker */}
      <div
        className="mb-4 p-4 rounded-2xl"
        style={{
          border: "1px solid rgba(241,229,172,0.25)",
          background: "rgba(255,255,255,0.02)",
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">
            Your Photos &amp; Memories
          </p>
          <span className="text-[10px] text-muted-foreground">{memories.length}/6</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {memories.map((m, i) => (
            <div
              key={i}
              className="relative aspect-square rounded-lg overflow-hidden group"
              style={{ border: "1px solid rgba(241,229,172,0.25)" }}
            >
              {m.type === "video" ? (
                <video src={m.preview} className="w-full h-full object-cover" muted playsInline />
              ) : (
                <img
                  src={m.preview}
                  alt={`Memory ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              )}
              <button
                onClick={() => removeMemory(i)}
                className="absolute top-1 right-1 w-5 h-5 rounded-full grid place-items-center bg-black/70 text-gold"
                aria-label="Remove memory"
              >
                <Trash2 size={10} />
              </button>
            </div>
          ))}
          {memories.length < 6 && (
            <button
              onClick={() => fileRef.current?.click()}
              className="aspect-square rounded-lg grid place-items-center active:scale-95 transition-transform"
              style={{
                border: "1px dashed rgba(241,229,172,0.5)",
                background: "rgba(241,229,172,0.04)",
              }}
              aria-label="Add photo from gallery"
            >
              <ImagePlus size={16} className="text-gold" />
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addMemories(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="text-[10px] text-muted-foreground mt-2.5 leading-relaxed">
          {memories.length === 0
            ? "Choose up to 6 photos from your gallery — your selected photos and song will be sent in your partner's DUO Card."
            : `${memories.length} ${memories.length === 1 ? "memory" : "memories"} selected from your gallery — ready to include in your card.`}
        </p>
      </div>

      {/* Track picker — always available */}
      <div
        className="mb-4 p-4 rounded-2xl"
        style={{
          border: "1px solid rgba(241,229,172,0.25)",
          background: "rgba(255,255,255,0.02)",
        }}
      >
        <audio
          ref={auditionAudioRef}
          onEnded={() => setAuditionKey(null)}
          onPause={() => setAuditionKey(null)}
          className="hidden"
        />
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] uppercase tracking-[0.3em] text-gold">Their Favorite Track</p>
          <span className="text-[10px] text-muted-foreground truncate max-w-[55%] text-right">
            {track.kind === "custom"
              ? `🎧 ${track.name}`
              : `${TRACK_PRESETS.find((p) => p.key === track.key)?.emoji ?? "🎵"} ${track.name}`}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {TRACK_PRESETS.map((p) => {
            const active = track.kind === "preset" && track.key === p.key;
            const isAuditioning = auditionKey === p.key;
            return (
              <div
                key={p.key}
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 transition-all"
                style={{
                  border: active
                    ? "1px solid rgba(241,229,172,0.55)"
                    : "1px solid rgba(241,229,172,0.15)",
                  background: active
                    ? "linear-gradient(180deg, rgba(241,229,172,0.14), rgba(241,229,172,0.02))"
                    : "rgba(255,255,255,0.02)",
                  boxShadow: active ? "0 8px 24px -14px rgba(241,229,172,0.4)" : undefined,
                }}
              >
                <button
                  type="button"
                  onClick={() => pickPreset(p)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left active:scale-[0.99]"
                >
                  <span className="text-base">{p.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-[13px] font-medium"
                      style={{ color: active ? "#F1E5AC" : "#EDEDED" }}
                    >
                      {p.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{p.mood}</p>
                  </div>
                  {active && <Check size={14} className="text-gold shrink-0" />}
                </button>
                <button
                  type="button"
                  onClick={() => void toggleAudition(p.key, p.url)}
                  aria-label={isAuditioning ? `Pause ${p.name}` : `Listen to ${p.name}`}
                  className="w-7 h-7 rounded-full grid place-items-center shrink-0 border border-gold/25 bg-gold/10 text-gold active:scale-90 transition-transform"
                >
                  {isAuditioning ? <Pause size={12} /> : <Play size={12} />}
                </button>
              </div>
            );
          })}
          <div
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all"
            style={{
              border:
                track.kind === "custom"
                  ? "1px solid rgba(241,229,172,0.55)"
                  : "1px dashed rgba(241,229,172,0.45)",
              background:
                track.kind === "custom"
                  ? "linear-gradient(180deg, rgba(241,229,172,0.14), rgba(241,229,172,0.02))"
                  : "rgba(241,229,172,0.03)",
            }}
          >
            <button
              type="button"
              onClick={() => audioRef.current?.click()}
              className="flex-1 min-w-0 flex items-center gap-3 text-left active:scale-[0.99]"
            >
              <Upload size={16} className="text-gold shrink-0" />
              <div className="flex-1 min-w-0">
                <p
                  className="text-[13px] font-medium truncate"
                  style={{ color: track.kind === "custom" ? "#F1E5AC" : "#EDEDED" }}
                >
                  {track.kind === "custom" ? track.name : "Upload their favorite song"}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {track.kind === "custom"
                    ? "Your chosen track plays on your partner's phone & PC"
                    : "MP3 · WAV · M4A — upload any song for your partner"}
                </p>
              </div>
              {track.kind === "custom" && <Check size={14} className="text-gold shrink-0" />}
            </button>
            {track.kind === "custom" && (
              <button
                type="button"
                onClick={() => void toggleAudition("custom", track.url)}
                aria-label={
                  auditionKey === "custom" ? `Pause ${track.name}` : `Listen to ${track.name}`
                }
                className="w-7 h-7 rounded-full grid place-items-center shrink-0 border border-gold/25 bg-gold/10 text-gold active:scale-90 transition-transform"
              >
                {auditionKey === "custom" ? <Pause size={12} /> : <Play size={12} />}
              </button>
            )}
          </div>
        </div>
        <input
          ref={audioRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            onAudioPick(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {phase === "idle" && (
        <>
          <button
            onClick={createCard}
            className="w-full py-4 rounded-2xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            style={{
              border: "1px solid rgba(241,229,172,0.5)",
              background: "linear-gradient(180deg, rgba(241,229,172,0.12), rgba(241,229,172,0.02))",
              boxShadow: "0 12px 40px -20px rgba(241,229,172,0.5)",
            }}
          >
            <Sparkles size={16} className="text-gold" />
            <span className="text-sm font-medium text-gold tracking-wide">
              Create Premium DUO Card Link
            </span>
          </button>
          {uploadError && (
            <p className="mt-2 text-center text-xs text-destructive">{uploadError}</p>
          )}
        </>
      )}

      {phase === "loading" &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 px-8 animate-fade-in"
            style={{ background: "rgba(11,11,11,0.94)", backdropFilter: "blur(8px)" }}
          >
            <div
              className="w-12 h-12 rounded-full animate-spin"
              style={{
                border: "2px solid rgba(241,229,172,0.15)",
                borderTopColor: "#F1E5AC",
              }}
            />
            <p className="text-[13px] text-gold tracking-wide text-center">{loaderStatus}</p>
          </div>,
          document.body,
        )}

      {phase === "ready" && (
        <div
          className="p-5 rounded-2xl animate-fade-in"
          style={{
            border: "1px solid rgba(241,229,172,0.45)",
            background: "linear-gradient(180deg, rgba(241,229,172,0.08), rgba(241,229,172,0.02))",
            boxShadow: "0 20px 60px -30px rgba(241,229,172,0.5)",
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="text-[10px] uppercase tracking-[0.3em] text-gold">✨ DUO Card Ready</p>
            <button
              onClick={createCard}
              className="text-[10px] text-gold/80 underline hover:text-gold"
            >
              Regenerate with edits
            </button>
          </div>
          <div
            className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl mb-3"
            style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(241,229,172,0.2)" }}
          >
            <Link2 size={14} className="text-gold shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-foreground truncate">{shareSummary}</p>
              <p className="text-[10px] text-muted-foreground truncate">
                {link
                  .split("?")[0]
                  ?.replace(/^https?:\/\//, "")
                  .replace(/\/+$/, "")}
                /...
              </p>
            </div>
            <button
              onClick={copyLink}
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-gold/25 bg-gold/10 px-2.5 py-1 text-[10px] font-semibold text-gold shrink-0 active:scale-90 transition-transform"
              aria-label="Copy link"
            >
              <Copy size={12} />
              <span>Copy</span>
            </button>
          </div>
          <div
            className="px-3 py-2 rounded-lg mb-4 text-[11px] text-foreground/80 leading-relaxed"
            style={{
              background: "rgba(241,229,172,0.06)",
              border: "1px solid rgba(241,229,172,0.2)",
            }}
          >
            ⏳ <span className="text-gold">Self-Destruct Protocol Active:</span> This private link
            will expire in 7 days
            {uploadedImageUrls.length > 0
              ? ` · ${uploadedImageUrls.length} ${uploadedImageUrls.length === 1 ? "photo" : "photos"} included.`
              : "."}
          </div>
          <div className="grid grid-cols-3 gap-2 mb-2">
            {(["WhatsApp", "Instagram", "Snapchat"] as const).map((p) => (
              <button
                key={p}
                onClick={() => shareTo(p)}
                className="py-3 rounded-xl flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                style={{
                  border: "1px solid rgba(241,229,172,0.5)",
                  background:
                    "linear-gradient(180deg, rgba(241,229,172,0.12), rgba(241,229,172,0.02))",
                }}
              >
                <MessageCircle size={13} className="text-gold" />
                <span className="text-[12px] font-semibold tracking-wide text-gold">{p}</span>
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              stopAudition();
              setShowPartner(true);
            }}
            className="w-full py-3 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            style={{
              background: "#F1E5AC",
              color: "#0B0B0B",
              boxShadow: "0 10px 30px -14px rgba(241,229,172,0.7)",
            }}
          >
            <Eye size={15} />
            <span className="text-sm font-semibold tracking-wide">Preview Partner View</span>
          </button>
        </div>
      )}

      {showSuccess &&
        !showPartner &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center px-5 pb-6 sm:pb-6 animate-fade-in"
            style={{ background: "rgba(11,11,11,0.92)", backdropFilter: "blur(10px)" }}
          >
            <div
              className="w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 rounded-3xl relative"
              style={{
                border: "1px solid rgba(241,229,172,0.45)",
                background:
                  "linear-gradient(180deg, rgba(241,229,172,0.10), rgba(241,229,172,0.02)), #0B0B0B",
                boxShadow: "0 30px 80px -40px rgba(241,229,172,0.6)",
              }}
            >
              <button
                onClick={() => setShowSuccess(false)}
                className="absolute top-4 right-4 text-muted-foreground active:scale-90 transition-transform"
                aria-label="Close"
              >
                <X size={16} />
              </button>
              <p className="text-[10px] uppercase tracking-[0.3em] text-gold">Card Created</p>
              <h3 className="mt-2 text-lg font-display font-light text-foreground leading-snug">
                ✨ Your DUO Peace Card is ready
              </h3>
              <div
                className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl my-4"
                style={{
                  background: "rgba(0,0,0,0.5)",
                  border: "1px solid rgba(241,229,172,0.2)",
                }}
              >
                <Link2 size={14} className="text-gold shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground truncate">{shareSummary}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {link
                      .split("?")[0]
                      ?.replace(/^https?:\/\//, "")
                      .replace(/\/+$/, "")}
                    /...
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {(["WhatsApp", "Instagram", "Snapchat"] as const).map((platform) => (
                  <button
                    key={platform}
                    onClick={() => shareTo(platform)}
                    className="min-w-0 py-3 rounded-xl flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
                    style={{
                      border: "1px solid rgba(241,229,172,0.5)",
                      background:
                        "linear-gradient(180deg, rgba(241,229,172,0.12), rgba(241,229,172,0.02))",
                    }}
                  >
                    <MessageCircle size={13} className="text-gold shrink-0" />
                    <span className="text-[11px] font-semibold text-gold truncate">{platform}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  stopAudition();
                  setShowPartner(true);
                }}
                className="w-full py-3.5 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                style={{ background: "#F1E5AC", color: "#0B0B0B" }}
              >
                <Eye size={15} />
                <span className="text-sm font-semibold tracking-wide">Preview Partner View 👁️</span>
              </button>
              <button
                onClick={async () => {
                  await copyLink();
                  setShowSuccess(false);
                }}
                className="mt-2 w-full py-3.5 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                style={{
                  border: "1px solid rgba(241,229,172,0.5)",
                  background:
                    "linear-gradient(180deg, rgba(241,229,172,0.12), rgba(241,229,172,0.02))",
                }}
              >
                <Copy size={15} className="text-gold" />
                <span className="text-sm font-semibold tracking-wide text-gold">
                  Copy &amp; Share Link 🔗
                </span>
              </button>
            </div>
          </div>,
          document.body,
        )}

      {showPartner && (
        <PartnerView
          message={message}
          expiresAt={expiresAt || Date.now() + 7 * 86400000}
          memories={uploadedImageUrls}
          track={
            uploadedAudioUrl && track.kind === "custom"
              ? { kind: "custom", url: uploadedAudioUrl, name: track.name }
              : track
          }
          mediaUrl={sharedMedia?.url}
          mediaType={sharedMedia?.type}
          onClose={() => setShowPartner(false)}
        />
      )}
    </div>
  );
}

/* -------------------- Partner View -------------------- */

type AudioEngine = {
  kind: "ambient";
  ctx: AudioContext;
  master: GainNode;
  oscillators: OscillatorNode[];
  lfo: OscillatorNode;
  intervalId?: number;
};

function createAmbient(
  freqs: [number, number, number],
  existingCtx?: AudioContext | null,
): AudioEngine {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = existingCtx && existingCtx.state !== "closed" ? existingCtx : new AudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const oscillators = freqs.map((f, idx) => {
    const o = ctx.createOscillator();
    o.type = idx === 0 ? "triangle" : "sine";
    o.frequency.value = idx === 0 ? f * 0.5 : f;
    const g = ctx.createGain();
    g.gain.value = idx === 0 ? 0.16 : 0.12;
    o.connect(g).connect(master);
    o.start();
    return o;
  });

  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.18;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.04;
  lfo.connect(lfoGain).connect(master.gain);
  lfo.start();

  // Gentle melodic shimmer cycling over the triad notes
  let step = 0;
  const intervalId = window.setInterval(() => {
    try {
      if (ctx.state !== "running") return;
      const now = ctx.currentTime;
      const noteFreq = freqs[step % freqs.length] * (step % 4 === 3 ? 2 : 1);
      step++;
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(noteFreq, now);
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      osc.connect(noteGain).connect(master);
      osc.start(now);
      osc.stop(now + 1.65);
    } catch {
      /* noop */
    }
  }, 1500);

  master.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.9);

  return { kind: "ambient", ctx, master, oscillators, lfo, intervalId };
}

export function PartnerView({
  message,
  expiresAt,
  memories,
  track,
  mediaUrl,
  mediaType,
  onClose,
}: {
  message: string;
  expiresAt: number;
  memories: string[];
  track: Track;
  mediaUrl?: string | null;
  mediaType?: DuoMediaType | null;
  onClose: () => void;
}) {
  const [entered, setEntered] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [typed, setTyped] = useState("");
  const [slide, setSlide] = useState(0);
  const [mediaLoading, setMediaLoading] = useState(Boolean(mediaUrl));
  const [mediaFailed, setMediaFailed] = useState(false);
  const engineRef = useRef<AudioEngine | null>(null);
  const unlockedCtxRef = useRef<AudioContext | null>(null);
  const userPausedRef = useRef(false);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const countdown = useCountdown(expiresAt);

  useEffect(() => {
    if (!entered) return;
    let i = 0;
    const id = setInterval(() => {
      i++;
      setTyped(message.slice(0, i));
      if (i >= message.length) clearInterval(id);
    }, 35);
    return () => clearInterval(id);
  }, [entered, message]);

  const galleryMemories = memories.length
    ? memories
    : mediaUrl && mediaType === "image"
      ? [mediaUrl]
      : [];
  const activeSlide = galleryMemories.length > 0 ? slide % galleryMemories.length : 0;

  useEffect(() => {
    if (!entered || galleryMemories.length <= 1) return;
    const id = setInterval(() => setSlide((s) => (s + 1) % galleryMemories.length), 3500);
    return () => clearInterval(id);
  }, [entered, galleryMemories.length]);

  const stopAmbientEngine = () => {
    const eng = engineRef.current;
    if (!eng) return;
    if (eng.intervalId) window.clearInterval(eng.intervalId);
    try {
      eng.oscillators.forEach((o) => {
        try {
          o.stop();
        } catch {
          /* noop */
        }
      });
      eng.lfo.stop();
      eng.master.disconnect();
    } catch {
      /* noop */
    }
    engineRef.current = null;
  };

  // Reload HTML audio cleanly whenever the selected track URL changes
  useEffect(() => {
    stopAmbientEngine();
    userPausedRef.current = false;
    const audio = htmlAudioRef.current;
    if (audio) {
      audio.load();
    }
  }, [track.url]);

  // Cleanup on unmount
  useEffect(() => {
    const audioNode = htmlAudioRef.current;
    return () => {
      const eng = engineRef.current;
      if (eng) {
        if (eng.intervalId) window.clearInterval(eng.intervalId);
        try {
          eng.master.gain.cancelScheduledValues(eng.ctx.currentTime);
          eng.master.gain.setValueAtTime(eng.master.gain.value, eng.ctx.currentTime);
          eng.master.gain.linearRampToValueAtTime(0, eng.ctx.currentTime + 0.3);
          setTimeout(() => {
            if (eng.ctx.state !== "closed") void eng.ctx.close();
          }, 400);
        } catch {
          /* noop */
        }
        engineRef.current = null;
      } else if (unlockedCtxRef.current && unlockedCtxRef.current.state !== "closed") {
        void unlockedCtxRef.current.close().catch(() => {});
        unlockedCtxRef.current = null;
      }
      if (audioNode) {
        try {
          audioNode.pause();
        } catch {
          /* noop */
        }
      }
    };
  }, []);

  const unlockAudioContextInGesture = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!unlockedCtxRef.current || unlockedCtxRef.current.state === "closed") {
        unlockedCtxRef.current = new AudioCtx();
      }
      const ctx = unlockedCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      // Trigger a silent 1-sample buffer inside the user gesture to lock-unlock iOS Safari WebAudio
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      /* noop */
    }
  };

  const startAmbientFallback = async (silent?: boolean) => {
    if (engineRef.current || userPausedRef.current) return;
    try {
      htmlAudioRef.current?.pause();
    } catch {
      /* noop */
    }
    try {
      const freqs: [number, number, number] =
        track.kind === "preset" ? track.freqs : [220, 261.63, 329.63];
      const eng = createAmbient(freqs, unlockedCtxRef.current);
      unlockedCtxRef.current = eng.ctx;
      if (eng.ctx.state === "suspended") await eng.ctx.resume();
      engineRef.current = eng;
      setPlaying(true);
      if (!silent) toast.message("Playing an ambient version instead ✨");
    } catch {
      /* noop */
    }
  };

  const enter = async () => {
    userPausedRef.current = false;
    // Synchronously unlock both WebAudio & HTMLMediaElement inside the tap gesture
    unlockAudioContextInGesture();
    const audio = htmlAudioRef.current;
    let playPromise: Promise<void> | null = null;
    if (audio) {
      audio.muted = false;
      audio.volume = 0.85;
      try {
        audio.currentTime = 0;
      } catch {
        /* noop */
      }
      playPromise = audio.play();
    }

    setEntered(true);

    try {
      if (!playPromise) throw new Error("audio element unavailable");
      await Promise.race([
        playPromise,
        new Promise<never>((_, reject) => {
          window.setTimeout(() => reject(new Error("audio load timeout")), 4500);
        }),
      ]);
      setPlaying(true);
      window.setTimeout(() => {
        const a = htmlAudioRef.current;
        if (a && !engineRef.current && !userPausedRef.current && (a.error || a.paused)) {
          void startAmbientFallback(true);
        }
      }, 4500);
    } catch {
      if (!userPausedRef.current) {
        await startAmbientFallback(track.kind === "preset");
      }
    }
  };

  const togglePlay = async () => {
    const a = htmlAudioRef.current;
    if (a && !engineRef.current) {
      if (playing) {
        userPausedRef.current = true;
        a.pause();
        setPlaying(false);
      } else {
        userPausedRef.current = false;
        unlockAudioContextInGesture();
        try {
          a.muted = false;
          a.volume = 0.85;
          await a.play();
          setPlaying(true);
        } catch {
          await startAmbientFallback(true);
        }
      }
      return;
    }
    const eng = engineRef.current;
    if (!eng) return;
    const now = eng.ctx.currentTime;
    if (playing) {
      userPausedRef.current = true;
      eng.master.gain.cancelScheduledValues(now);
      eng.master.gain.setValueAtTime(eng.master.gain.value, now);
      eng.master.gain.linearRampToValueAtTime(0, now + 0.25);
      setPlaying(false);
    } else {
      userPausedRef.current = false;
      if (eng.ctx.state === "suspended") await eng.ctx.resume();
      eng.master.gain.cancelScheduledValues(now);
      eng.master.gain.setValueAtTime(eng.master.gain.value, now);
      eng.master.gain.linearRampToValueAtTime(0.22, now + 0.4);
      setPlaying(true);
    }
  };

  const trackLabel =
    track.kind === "custom"
      ? `🎧 ${track.name}`
      : `${TRACK_PRESETS.find((p) => p.key === track.key)?.emoji ?? "🎵"} ${track.name}`;

  const overlay = (
    <div className="fixed inset-0 z-[100] bg-[#0B0B0B] overflow-y-auto">
      <audio
        ref={htmlAudioRef}
        src={track.url}
        preload="auto"
        loop
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => {
          if (!engineRef.current) setPlaying(false);
        }}
        onError={() => {
          if (entered && !engineRef.current && !userPausedRef.current) {
            void startAmbientFallback(true);
          }
        }}
        className="hidden"
      />

      <button
        onClick={onClose}
        className="absolute top-4 left-4 z-20 w-9 h-9 rounded-full grid place-items-center"
        style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(241,229,172,0.25)",
        }}
        aria-label="Close preview"
      >
        <X size={16} className="text-gold" />
      </button>

      {!entered ? (
        <div className="min-h-full flex flex-col items-center justify-center px-8 text-center">
          {mediaUrl && !mediaFailed && (
            <div
              className="relative w-full max-w-md rounded-2xl overflow-hidden mb-6"
              style={{ border: "1px solid rgba(241,229,172,0.25)" }}
            >
              {mediaLoading && (
                <div className="absolute inset-0 z-10 grid place-items-center bg-background/80">
                  <div className="w-7 h-7 rounded-full border-2 border-gold/20 border-t-gold animate-spin" />
                </div>
              )}
              {mediaType === "video" ? (
                <video
                  src={mediaUrl}
                  controls
                  autoPlay
                  muted
                  playsInline
                  className="w-full max-h-[65vh] object-contain"
                  onLoadedData={() => setMediaLoading(false)}
                  onError={() => {
                    setMediaLoading(false);
                    setMediaFailed(true);
                  }}
                />
              ) : (
                <img
                  src={mediaUrl}
                  alt="Shared memory"
                  className="w-full max-h-[65vh] object-contain"
                  onLoad={() => setMediaLoading(false)}
                  onError={() => {
                    setMediaLoading(false);
                    setMediaFailed(true);
                  }}
                />
              )}
            </div>
          )}
          {mediaFailed && (
            <div className="mb-6 p-4 rounded-xl text-center text-xs text-muted-foreground card-surface">
              This memory couldn't load. The message is still here for you.
            </div>
          )}

          {!mediaUrl && (
            <div
              className="w-20 h-20 rounded-full grid place-items-center mb-8 animate-pulse"
              style={{
                border: "1px solid rgba(241,229,172,0.5)",
                background: "radial-gradient(circle, rgba(241,229,172,0.2), transparent 70%)",
                boxShadow: "0 0 40px rgba(241,229,172,0.3)",
              }}
            >
              <Music size={30} className="text-gold" />
            </div>
          )}
          <p className="text-[10px] uppercase tracking-[0.35em] text-gold mb-4">
            Private Invitation
          </p>
          <h2 className="text-xl font-display font-light text-foreground leading-relaxed max-w-sm">
            A private digital peace offering has been created for you by your partner.
          </h2>
          <div
            className="mt-6 px-4 py-2 rounded-full flex items-center gap-2"
            style={{
              border: "1px solid rgba(241,229,172,0.35)",
              background: "rgba(241,229,172,0.05)",
            }}
          >
            <Music size={12} className="text-gold" />
            <span className="text-[11px] text-gold/90 tracking-wide">
              Chosen for you: {trackLabel}
            </span>
          </div>
          {galleryMemories.length > 0 && (
            <p className="text-[11px] text-gold/75 mt-3">
              📸 {galleryMemories.length}{" "}
              {galleryMemories.length === 1 ? "selected photo" : "selected photos"} inside
            </p>
          )}
          <p className="text-sm text-muted-foreground mt-6 flex items-center gap-2">
            <Headphones size={14} className="text-gold" />
            Put on earphones and tap below to unlock.
          </p>
          <button
            onClick={enter}
            className="mt-10 px-8 py-4 rounded-full active:scale-95 transition-transform"
            style={{
              background: "#F1E5AC",
              color: "#0B0B0B",
              boxShadow: "0 20px 60px -20px rgba(241,229,172,0.6)",
            }}
          >
            <span className="text-sm font-semibold tracking-[0.15em]">TAP TO ENTER & LISTEN</span>
          </button>
        </div>
      ) : (
        <div className="min-h-full px-6 pt-16 pb-32 max-w-md mx-auto animate-fade-in">
          <div
            className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full flex items-center gap-1.5"
            style={{
              background: "rgba(0,0,0,0.5)",
              border: "1px solid rgba(241,229,172,0.25)",
              opacity: 0.85,
            }}
          >
            <Clock size={11} className="text-gold" />
            <span className="text-[10px] text-gold/90 font-mono tracking-wide">{countdown}</span>
          </div>

          {mediaUrl && mediaType === "video" && !mediaFailed && (
            <div
              className="relative w-full rounded-xl overflow-hidden mb-6"
              style={{ border: "1px solid rgba(241,229,172,0.25)" }}
            >
              {mediaLoading && (
                <div className="absolute inset-0 z-10 grid place-items-center bg-background/80">
                  <div className="w-7 h-7 rounded-full border-2 border-gold/20 border-t-gold animate-spin" />
                </div>
              )}
              <video
                src={mediaUrl}
                controls
                autoPlay
                loop
                playsInline
                className="w-full max-h-[65vh] object-contain"
                onLoadedData={() => setMediaLoading(false)}
                onError={() => {
                  setMediaLoading(false);
                  setMediaFailed(true);
                }}
              />
            </div>
          )}
          {mediaFailed && (
            <div className="mb-4 p-4 rounded-xl text-center text-xs text-muted-foreground card-surface">
              This video couldn't load. The photos and message are still here for you.
            </div>
          )}

          {galleryMemories.length > 0 ? (
            <div
              className="relative w-full aspect-square rounded-2xl overflow-hidden mb-6"
              style={{ border: "1px solid rgba(241,229,172,0.25)" }}
            >
              {galleryMemories.map((src, i) => (
                <img
                  key={`${src.slice(0, 32)}-${i}`}
                  src={src}
                  alt={`Memory ${i + 1} of ${galleryMemories.length}`}
                  aria-hidden={activeSlide !== i}
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
                  style={{
                    opacity: activeSlide === i ? 1 : 0,
                    zIndex: activeSlide === i ? 1 : 0,
                  }}
                />
              ))}
              <div
                className="pointer-events-none absolute inset-0 z-[2]"
                style={{
                  background: "linear-gradient(180deg, transparent 55%, rgba(11,11,11,0.88))",
                }}
              />
              {galleryMemories.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setSlide((activeSlide - 1 + galleryMemories.length) % galleryMemories.length)
                    }
                    className="absolute z-10 left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full grid place-items-center text-foreground"
                    style={{
                      background: "rgba(11,11,11,0.65)",
                      border: "1px solid rgba(241,229,172,0.35)",
                    }}
                    aria-label="Previous memory"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={() => setSlide((activeSlide + 1) % galleryMemories.length)}
                    className="absolute z-10 right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full grid place-items-center text-foreground"
                    style={{
                      background: "rgba(11,11,11,0.65)",
                      border: "1px solid rgba(241,229,172,0.35)",
                    }}
                    aria-label="Next memory"
                  >
                    <ChevronRight size={18} />
                  </button>
                  <div
                    className="absolute z-10 bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full px-3 py-1.5"
                    style={{ background: "rgba(11,11,11,0.7)" }}
                  >
                    <span className="text-[11px] text-foreground">
                      {activeSlide + 1} / {galleryMemories.length}
                    </span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div
              className="mb-6 p-5 rounded-2xl flex items-center gap-3"
              style={{
                border: "1px solid rgba(241,229,172,0.25)",
                background:
                  "linear-gradient(180deg, rgba(241,229,172,0.08), rgba(241,229,172,0.02))",
              }}
            >
              <div
                className="w-11 h-11 rounded-full grid place-items-center shrink-0"
                style={{
                  border: "1px solid rgba(241,229,172,0.45)",
                  background: "rgba(241,229,172,0.1)",
                }}
              >
                <Music size={18} className="text-gold" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.25em] text-gold">Dedicated Track</p>
                <p className="text-sm font-medium text-foreground truncate">{trackLabel}</p>
              </div>
            </div>
          )}

          <div
            className="min-h-[140px] p-5 rounded-2xl"
            style={{
              border: "1px solid rgba(241,229,172,0.3)",
              background: "linear-gradient(180deg, rgba(241,229,172,0.06), rgba(241,229,172,0.01))",
            }}
          >
            <p className="text-[10px] uppercase tracking-[0.3em] text-gold mb-3">
              A Message For You
            </p>
            <p className="text-[15px] leading-relaxed text-foreground/95">
              {typed}
              <span className="inline-block w-0.5 h-4 ml-0.5 bg-gold align-middle animate-pulse" />
            </p>
          </div>

          <div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2.5 rounded-full max-w-[90vw]"
            style={{
              background: "rgba(11,11,11,0.85)",
              border: "1px solid rgba(241,229,172,0.4)",
              boxShadow: "0 20px 40px -20px rgba(241,229,172,0.4)",
              backdropFilter: "blur(12px)",
            }}
          >
            <button
              onClick={togglePlay}
              aria-label={playing ? "Pause music" : "Play music"}
              className="text-gold active:scale-90 transition-transform"
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <div className="flex items-end gap-0.5 h-4">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="w-0.5 bg-gold rounded-full"
                  style={{
                    height: playing ? `${30 + ((i * 17) % 70)}%` : "20%",
                    animation: playing
                      ? `eq 0.9s ease-in-out ${i * 0.12}s infinite alternate`
                      : undefined,
                  }}
                />
              ))}
            </div>
            <span className="text-[11px] text-foreground/90 whitespace-nowrap truncate max-w-[45vw]">
              {playing ? "Playing" : "Paused"}: {trackLabel}
            </span>
          </div>

          <style>{`@keyframes eq { from { height: 20%; } to { height: 90%; } }`}</style>
        </div>
      )}
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(overlay, document.body);
  }
  return overlay;
}
