import { FFmpeg } from "@ffmpeg/ffmpeg";
import { toBlobURL } from "@ffmpeg/util";
import { FFMPEG_CORE_LOCAL_PATH, FFMPEG_WASM_LOCAL_PATH } from "../constants";
import type { ExportMode } from "../types/video";
import { resolveLocalAssetUrl } from "./baseUrl";
import { buildExportFilename, buildFfmpegArgs, splitFileName } from "./ffmpegCommands";
import { loadLocalWasmBlobUrl } from "./wasmLoader";

export interface RunExportCallbacks {
  onStatus: (status: "loading-engine" | "writing-input" | "processing", message: string) => void;
  onProgress: (percent: number) => void;
  onLog: (line: string) => void;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

let ffmpegInstance: FFmpeg | null = null;
let loadedCoreUrls: { coreURL: string; wasmURL: string } | null = null;

async function ensureLocalFfmpegLoaded(
  onLog: (line: string) => void
): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }

  const instance = new FFmpeg();

  if (!loadedCoreUrls) {
    const baseHref = document.baseURI || window.location.href;
    const coreHref = resolveLocalAssetUrl(FFMPEG_CORE_LOCAL_PATH, baseHref);
    const wasmHref = resolveLocalAssetUrl(FFMPEG_WASM_LOCAL_PATH, baseHref);
    onLog(`Caricamento librerie locali offline: ${FFMPEG_CORE_LOCAL_PATH}, ${FFMPEG_WASM_LOCAL_PATH}`);

    const [coreURL, wasmURL] = await Promise.all([
      toBlobURL(coreHref, "text/javascript"),
      loadLocalWasmBlobUrl(wasmHref),
    ]);
    loadedCoreUrls = { coreURL, wasmURL };
  }

  await instance.load({
    coreURL: loadedCoreUrls.coreURL,
    wasmURL: loadedCoreUrls.wasmURL,
  });

  ffmpegInstance = instance;
  return instance;
}

export function abortFfmpeg(): void {
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {
      // Ignore termination error
    }
    ffmpegInstance = null;
  }
}

export async function runFfmpegExport(
  file: File,
  mode: ExportMode,
  inTime: number,
  outTime: number,
  callbacks: RunExportCallbacks
): Promise<ExportResult> {
  callbacks.onStatus("loading-engine", "Inizializzazione motore FFmpeg locale (single-thread)...");
  callbacks.onProgress(2);

  const ffmpeg = await ensureLocalFfmpegLoaded(callbacks.onLog);

  const logHandler = ({ message }: { message: string }) => {
    if (message && message.trim()) {
      callbacks.onLog(message);
    }
  };

  const progressHandler = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress)) {
      const clamped = Math.min(Math.max(progress, 0), 1);
      const mapped = Math.round(10 + clamped * 88);
      callbacks.onProgress(mapped);
    }
  };

  ffmpeg.on("log", logHandler);
  ffmpeg.on("progress", progressHandler);

  const { ext } = splitFileName(file.name);
  const safeInputExt = ext === "mov" ? "mov" : "mp4";
  const inputVirtualName = `input_source.${safeInputExt}`;
  const descriptor = buildExportFilename(file.name, mode, inTime, outTime);
  const outputVirtualName = `output_result.${descriptor.extension}`;

  try {
    callbacks.onStatus("writing-input", `Caricamento di "${file.name}" nella memoria locale...`);
    callbacks.onProgress(6);
    const buffer = await file.arrayBuffer();
    await ffmpeg.writeFile(inputVirtualName, new Uint8Array(buffer));

    const args = buildFfmpegArgs({
      inputName: inputVirtualName,
      outputName: outputVirtualName,
      mode,
      inTime,
      outTime,
    });

    callbacks.onLog(`Comando FFmpeg: ffmpeg ${args.join(" ")}`);
    callbacks.onStatus(
      "processing",
      mode === "trim-lossless"
        ? "Taglio istantaneo senza perdite (-c copy) in corso..."
        : "Codifica video ad alta qualità (H.264 CRF 14) in corso..."
    );
    callbacks.onProgress(10);

    const exitCode = await ffmpeg.exec(args);
    if (exitCode !== 0) {
      throw new Error(`FFmpeg ha restituito il codice di uscita ${exitCode}.`);
    }

    callbacks.onProgress(99);
    const rawOutput = await ffmpeg.readFile(outputVirtualName);
    const bytes = rawOutput instanceof Uint8Array ? new Uint8Array(rawOutput) : new TextEncoder().encode(String(rawOutput));
    const blob = new Blob([bytes], { type: descriptor.mimeType });

    return {
      blob,
      filename: descriptor.filename,
      mimeType: descriptor.mimeType,
    };
  } finally {
    ffmpeg.off("log", logHandler);
    ffmpeg.off("progress", progressHandler);
    try {
      await ffmpeg.deleteFile(inputVirtualName);
    } catch {
      // Ignore cleanup miss
    }
    try {
      await ffmpeg.deleteFile(outputVirtualName);
    } catch {
      // Ignore cleanup miss
    }
  }
}
