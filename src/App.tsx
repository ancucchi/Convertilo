import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { APP_VERSION, BUILD_DATE } from "./constants";
import { DropZone } from "./components/DropZone";
import { ExportActions } from "./components/ExportActions";
import { FooterBar } from "./components/FooterBar";
import { Header } from "./components/Header";
import { HelpView } from "./components/HelpView";
import { AlertIcon, PlayIcon } from "./components/Icons";
import { TransportControls } from "./components/TransportControls";
import { VideoTimeline } from "./components/VideoTimeline";
import type { ExportMode, ProcessingState, VideoMetadata } from "./types/video";
import { buildExportFilename } from "./utils/ffmpegCommands";
import { abortFfmpeg, runFfmpegExport } from "./utils/ffmpegService";
import { inspectVideoFile } from "./utils/mp4Inspector";
import { commitSaveTarget, prepareSaveLocation } from "./utils/saveFile";
import { clampInOut, findAdjacentKeyframe, stepFrame } from "./utils/timecode";

// Expose global version constants as specified
declare global {
  interface Window {
    APP_VERSION?: string;
    BUILD_DATE?: string;
  }
}

if (typeof window !== "undefined") {
  window.APP_VERSION = APP_VERSION;
  window.BUILD_DATE = BUILD_DATE;
}

const INITIAL_PROCESSING: ProcessingState = {
  status: "idle",
  mode: null,
  progress: 0,
  message: "",
  errorDetail: null,
  outputFileName: null,
  logs: [],
};

export default function App() {
  const isHelpMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("help") === "1";

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [previewUnsupported, setPreviewUnsupported] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [inPoint, setInPoint] = useState(0);
  const [outPoint, setOutPoint] = useState(0);

  const [processing, setProcessing] = useState<ProcessingState>(INITIAL_PROCESSING);

  // Clean up object URL on unmount or file change
  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const isBusy =
    processing.status === "loading-engine" ||
    processing.status === "writing-input" ||
    processing.status === "processing" ||
    processing.status === "saving";

  const handleOpenFilePicker = useCallback(() => {
    if (!isBusy) {
      fileInputRef.current?.click();
    }
  }, [isBusy]);

  const loadSelectedFile = useCallback(
    async (file: File) => {
      const lowerName = file.name.toLowerCase();
      if (!lowerName.endsWith(".mov") && !lowerName.endsWith(".mp4")) {
        setLoadError("Formato non supportato. Seleziona un file video .MOV o .MP4.");
        return;
      }

      setLoadError(null);
      setPreviewUnsupported(false);
      setIsPlaying(false);
      setCurrentTime(0);
      setProcessing(INITIAL_PROCESSING);

      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }

      const nextUrl = URL.createObjectURL(file);
      setVideoFile(file);
      setVideoUrl(nextUrl);

      const inspected = await inspectVideoFile(file);
      setMetadata(inspected);
      setInPoint(0);
      setOutPoint(inspected.duration);
    },
    [videoUrl]
  );

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void loadSelectedFile(file);
    }
    e.target.value = "";
  };

  const handleWorkspaceDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (isBusy) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      void loadSelectedFile(file);
    }
  };

  // Sync HTML5 video time & duration fallback
  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid) return;

    setPreviewUnsupported(false);
    setMetadata((prev) => {
      if (!prev) return prev;
      const nextDuration = prev.duration > 0 ? prev.duration : Number.isFinite(vid.duration) ? vid.duration : 0;
      const nextWidth = prev.width > 0 ? prev.width : vid.videoWidth || 0;
      const nextHeight = prev.height > 0 ? prev.height : vid.videoHeight || 0;
      return {
        ...prev,
        duration: nextDuration,
        width: nextWidth,
        height: nextHeight,
      };
    });

    setOutPoint((prevOut) => {
      if (prevOut > 0) return prevOut;
      return Number.isFinite(vid.duration) ? vid.duration : 0;
    });
  };

  const seekTo = useCallback(
    (time: number) => {
      const duration = metadata?.duration ?? 0;
      const clamped = Math.min(Math.max(0, time), duration);
      setCurrentTime(clamped);
      const vid = videoRef.current;
      if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
        vid.currentTime = clamped;
      }
    },
    [metadata?.duration]
  );

  const handleTogglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid || previewUnsupported) return;
    if (vid.paused) {
      void vid.play().catch(() => {
        setPreviewUnsupported(true);
      });
    } else {
      vid.pause();
    }
  }, [previewUnsupported]);

  const handleStepFrame = useCallback(
    (direction: -1 | 1) => {
      if (!metadata) return;
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        vid.pause();
      }
      const nextTime = stepFrame(currentTime, direction, metadata.fps, metadata.duration);
      seekTo(nextTime);
    },
    [metadata, currentTime, seekTo]
  );

  const handleJumpKeyframe = useCallback(
    (direction: -1 | 1) => {
      if (!metadata || metadata.keyframes.length === 0) return;
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        vid.pause();
      }
      const target = findAdjacentKeyframe(metadata.keyframes, currentTime, direction);
      if (target !== null) {
        seekTo(target);
      }
    },
    [metadata, currentTime, seekTo]
  );

  const handleSetIn = useCallback(() => {
    if (!metadata) return;
    const clamped = clampInOut(currentTime, Math.max(currentTime, outPoint), metadata.duration);
    setInPoint(clamped.inPoint);
    setOutPoint(clamped.outPoint);
  }, [metadata, currentTime, outPoint]);

  const handleSetOut = useCallback(() => {
    if (!metadata) return;
    const clamped = clampInOut(Math.min(inPoint, currentTime), currentTime, metadata.duration);
    setInPoint(clamped.inPoint);
    setOutPoint(clamped.outPoint);
  }, [metadata, inPoint, currentTime]);

  const handleResetInOut = useCallback(() => {
    if (!metadata) return;
    setInPoint(0);
    setOutPoint(metadata.duration);
  }, [metadata]);

  // Smooth playhead animation loop during playback
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        setCurrentTime(vid.currentTime);
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!metadata) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === "i" || e.key === "I") {
        e.preventDefault();
        handleSetIn();
      } else if (e.key === "o" || e.key === "O") {
        e.preventDefault();
        handleSetOut();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (e.shiftKey) {
          handleJumpKeyframe(-1);
        } else {
          handleStepFrame(-1);
        }
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (e.shiftKey) {
          handleJumpKeyframe(1);
        } else {
          handleStepFrame(1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [metadata, handleTogglePlay, handleSetIn, handleSetOut, handleStepFrame, handleJumpKeyframe]);

  const handleExport = async (mode: ExportMode) => {
    if (!videoFile || !metadata || isBusy) return;

    const descriptor = buildExportFilename(videoFile.name, mode, inPoint, outPoint);
    const saveTarget = await prepareSaveLocation(
      descriptor.filename,
      descriptor.extension,
      descriptor.mimeType
    );

    if (!saveTarget) {
      // User cancelled native Save As dialog
      return;
    }

    setProcessing({
      status: "loading-engine",
      mode,
      progress: 1,
      message: "Preparazione motore FFmpeg locale...",
      errorDetail: null,
      outputFileName: null,
      logs: [],
    });

    try {
      const result = await runFfmpegExport(videoFile, mode, inPoint, outPoint, {
        onStatus: (status, message) => {
          setProcessing((prev) => ({
            ...prev,
            status,
            message,
          }));
        },
        onProgress: (progress) => {
          setProcessing((prev) => ({
            ...prev,
            progress,
          }));
        },
        onLog: (line) => {
          setProcessing((prev) => ({
            ...prev,
            logs: [...prev.logs.slice(-150), line],
          }));
        },
      });

      setProcessing((prev) => ({
        ...prev,
        status: "saving",
        progress: 99,
        message: "Salvataggio del file su disco...",
      }));

      const savedName = await commitSaveTarget(saveTarget, result.blob);

      setProcessing((prev) => ({
        ...prev,
        status: "completed",
        progress: 100,
        message: "Esportazione completata con successo.",
        outputFileName: savedName,
      }));
    } catch (error) {
      const errorText = error instanceof Error ? error.message : String(error);
      setProcessing((prev) => ({
        ...prev,
        status: "error",
        message: "Si è verificato un errore durante l'elaborazione.",
        errorDetail: errorText,
      }));
    }
  };

  const handleAbort = () => {
    abortFfmpeg();
    setProcessing((prev) => ({
      ...prev,
      status: "error",
      message: "Elaborazione annullata dall'utente.",
      errorDetail: "Processo FFmpeg terminato manualmente.",
    }));
  };

  const selectionValid = Boolean(metadata && outPoint - inPoint > 0.01);

  if (isHelpMode) {
    return (
      <div className="flex min-h-screen flex-col bg-[#0B0D11] text-slate-100">
        <Header
          metadata={null}
          isProcessing={false}
          isHelpMode
          onOpenFilePicker={handleOpenFilePicker}
        />

        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-6 py-6">
          <HelpView />
        </main>

        <FooterBar showShortcuts={false} />
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen flex-col bg-[#0B0D11] text-slate-100"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleWorkspaceDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".mov,.mp4,video/quicktime,video/mp4"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Seleziona file video .MOV o .MP4"
      />

      <Header
        metadata={metadata}
        isProcessing={isBusy}
        onOpenFilePicker={handleOpenFilePicker}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center gap-3 px-6 py-3.5">
        {!metadata || !videoUrl ? (
          <DropZone
            onFileSelected={(file) => void loadSelectedFile(file)}
            onOpenFilePicker={handleOpenFilePicker}
            errorMessage={loadError}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {/* Viewport Stage */}
            <div className="relative flex min-h-[220px] max-h-[40vh] items-center justify-center overflow-hidden rounded-xl border border-[#262C38] bg-[#050608]">
              <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                preload="metadata"
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onTimeUpdate={() => {
                  if (videoRef.current) {
                    setCurrentTime(videoRef.current.currentTime);
                  }
                }}
                onError={() => setPreviewUnsupported(true)}
                onClick={handleTogglePlay}
                className="max-h-[40vh] w-full cursor-pointer object-contain"
              />

              {!isPlaying && !previewUnsupported && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label="Riproduci anteprima video"
                  className="absolute flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white transition-transform hover:scale-105 hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-amber-400"
                >
                  <PlayIcon className="ml-0.5 h-6 w-6" />
                </button>
              )}

              {previewUnsupported && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0D11]/95 px-6 text-center">
                  <AlertIcon className="mb-3 h-8 w-8 text-amber-400" />
                  <p className="max-w-lg text-sm font-semibold text-slate-100">
                    Anteprima visiva non decodificabile nativamente dal browser per questo codec (
                    {metadata.codecLabel}).
                  </p>
                  <p className="mt-1.5 max-w-lg text-xs text-slate-400">
                    L&apos;analisi della timeline, i keyframe e i tre pulsanti di esportazione FFmpeg
                    funzionano comunque regolarmente.
                  </p>
                </div>
              )}
            </div>

            {/* Transport & Range Controls */}
            <TransportControls
              currentTime={currentTime}
              duration={metadata.duration}
              isPlaying={isPlaying}
              inPoint={inPoint}
              outPoint={outPoint}
              hasKeyframes={metadata.keyframes.length > 0}
              onTogglePlay={handleTogglePlay}
              onStepFrame={handleStepFrame}
              onJumpKeyframe={handleJumpKeyframe}
              onSetIn={handleSetIn}
              onSetOut={handleSetOut}
              onResetInOut={handleResetInOut}
              onSeekToIn={() => seekTo(inPoint)}
              onSeekToOut={() => seekTo(outPoint)}
            />

            {/* Scrubbing Timeline */}
            <VideoTimeline
              duration={metadata.duration}
              currentTime={currentTime}
              inPoint={inPoint}
              outPoint={outPoint}
              keyframes={metadata.keyframes}
              isAllIntra={metadata.isAllIntra}
              onSeek={seekTo}
              onChangeIn={(val) => setInPoint(val)}
              onChangeOut={(val) => setOutPoint(val)}
            />

            {/* Three Prominent Export Actions & Progress */}
            <ExportActions
              disabled={!videoFile}
              selectionValid={selectionValid}
              originalExtension={metadata.extension}
              processing={processing}
              onExport={(mode) => void handleExport(mode)}
              onAbort={handleAbort}
              onDismissStatus={() => setProcessing(INITIAL_PROCESSING)}
            />
          </div>
        )}
      </main>

      <FooterBar />
    </div>
  );
}
