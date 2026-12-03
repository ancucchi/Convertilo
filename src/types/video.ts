export type ExportMode = "full-h264" | "trim-h264" | "trim-lossless";

export interface VideoMetadata {
  fileName: string;
  fileSize: number;
  mimeType: string;
  extension: string;
  width: number;
  height: number;
  codecRaw: string;
  codecLabel: string;
  duration: number;
  fps: number;
  totalFrames: number;
  keyframes: number[];
  isAllIntra: boolean;
  hasAudio: boolean;
  audioCodec?: string;
}

export type ProcessingStatus =
  | "idle"
  | "loading-engine"
  | "writing-input"
  | "processing"
  | "saving"
  | "completed"
  | "error";

export interface ProcessingState {
  status: ProcessingStatus;
  mode: ExportMode | null;
  progress: number;
  message: string;
  errorDetail: string | null;
  outputFileName: string | null;
  logs: string[];
}
