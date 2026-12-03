import type { ExportMode } from "../types/video";
import { formatTimecode } from "./timecode";

export interface ExportFileDescriptor {
  filename: string;
  extension: string;
  mimeType: string;
}

export function splitFileName(fileName: string): { stem: string; ext: string } {
  const lastDot = fileName.lastIndexOf(".");
  if (lastDot <= 0) {
    return { stem: fileName || "video", ext: "mp4" };
  }
  return {
    stem: fileName.slice(0, lastDot),
    ext: fileName.slice(lastDot + 1).toLowerCase() || "mp4",
  };
}

export function formatFilenameTime(seconds: number): string {
  return formatTimecode(seconds).replace(/:/g, "-");
}

export function buildExportFilename(
  originalName: string,
  mode: ExportMode,
  inTime = 0,
  outTime = 0
): ExportFileDescriptor {
  const { stem, ext } = splitFileName(originalName);
  const safeExt = ext === "mov" ? "mov" : "mp4";
  const inLabel = formatFilenameTime(inTime);
  const outLabel = formatFilenameTime(outTime);

  switch (mode) {
    case "full-h264":
      return {
        filename: `${stem}_converted.mp4`,
        extension: "mp4",
        mimeType: "video/mp4",
      };
    case "trim-h264":
      return {
        filename: `${stem}_recoded_and_cutted_from_(${inLabel})_to_(${outLabel}).mp4`,
        extension: "mp4",
        mimeType: "video/mp4",
      };
    case "trim-lossless":
      return {
        filename: `${stem}_cutted_from_(${inLabel})_to_(${outLabel}).${safeExt}`,
        extension: safeExt,
        mimeType: safeExt === "mov" ? "video/quicktime" : "video/mp4",
      };
  }
}

export interface BuildFfmpegArgsParams {
  inputName: string;
  outputName: string;
  mode: ExportMode;
  inTime?: number;
  outTime?: number;
}

export function buildFfmpegArgs({
  inputName,
  outputName,
  mode,
  inTime = 0,
  outTime = 0,
}: BuildFfmpegArgsParams): string[] {
  const safeIn = Math.max(0, Number.isFinite(inTime) ? inTime : 0);
  const safeOut = Math.max(safeIn, Number.isFinite(outTime) ? outTime : safeIn);
  const clipDuration = safeOut - safeIn;

  if (mode === "full-h264") {
    return [
      "-i",
      inputName,
      "-map",
      "0:v:0",
      "-map",
      "0:a?",
      "-map_metadata",
      "0",
      "-c:v",
      "libx264",
      "-crf",
      "14",
      "-preset",
      "slow",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-c:a",
      "aac",
      "-b:a",
      "320k",
      outputName,
    ];
  }

  if (mode === "trim-h264") {
    const args: string[] = [];
    if (safeIn > 0.001) {
      args.push("-ss", safeIn.toFixed(6));
    }
    args.push("-i", inputName);
    if (clipDuration > 0.001) {
      args.push("-t", clipDuration.toFixed(6));
    }
    args.push(
      "-map",
      "0:v:0",
      "-map",
      "0:a?",
      "-map_metadata",
      "0",
      "-c:v",
      "libx264",
      "-crf",
      "14",
      "-preset",
      "slow",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-c:a",
      "aac",
      "-b:a",
      "320k",
      outputName
    );
    return args;
  }

  // trim-lossless: instant stream copy without re-encoding
  const args: string[] = [];
  if (safeIn > 0.001) {
    args.push("-ss", safeIn.toFixed(6));
  }
  args.push("-i", inputName);
  if (clipDuration > 0.001) {
    args.push("-t", clipDuration.toFixed(6));
  }
  args.push(
    "-map",
    "0:v:0",
    "-map",
    "0:a?",
    "-map_metadata",
    "0",
    "-c",
    "copy",
    "-avoid_negative_ts",
    "make_zero",
    outputName
  );
  return args;
}
