import * as MP4Box from "mp4box";
import type { Movie, Sample, Track } from "mp4box";
import type { VideoMetadata } from "../types/video";
import { formatFriendlyCodec } from "./timecode";

const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB sequential chunks (keepMdatData=false skips media payload in RAM)

export async function inspectVideoFile(file: File): Promise<VideoMetadata> {
  const dotIdx = file.name.lastIndexOf(".");
  const extension = dotIdx > 0 ? file.name.slice(dotIdx + 1).toLowerCase() : "mp4";
  const mimeType = file.type || (extension === "mov" ? "video/quicktime" : "video/mp4");

  try {
    const parsed = await parseWithMp4Box(file);
    if (parsed) {
      return {
        fileName: file.name,
        fileSize: file.size,
        mimeType,
        extension,
        ...parsed,
      };
    }
  } catch {
    // Fallback below if box structure is incomplete or non-ISO
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    mimeType,
    extension,
    width: 0,
    height: 0,
    codecRaw: "Sconosciuto",
    codecLabel: "Formato video",
    duration: 0,
    fps: 30,
    totalFrames: 0,
    keyframes: [],
    isAllIntra: false,
    hasAudio: false,
  };
}

async function parseWithMp4Box(
  file: File
): Promise<Omit<VideoMetadata, "fileName" | "fileSize" | "mimeType" | "extension"> | null> {
  const isoFile = MP4Box.createFile(false);

  let readyInfo: Movie | null = null;
  let parseError = false;

  isoFile.onError = () => {
    parseError = true;
  };

  isoFile.onReady = (info: Movie) => {
    readyInfo = info;
  };

  let offset = 0;
  while (offset < file.size && !parseError) {
    const end = Math.min(offset + CHUNK_SIZE, file.size);
    const sliceBuffer = await file.slice(offset, end).arrayBuffer();
    const mp4Buf = sliceBuffer as MP4Box.MP4BoxBuffer;
    mp4Buf.fileStart = offset;
    const nextOffset = isoFile.appendBuffer(mp4Buf);
    if (typeof nextOffset === "number" && nextOffset > offset) {
      offset = nextOffset;
    } else {
      offset = end;
    }

    // Once moov is parsed and sample tables are populated, we already have stss/stts
    if (readyInfo && offset >= file.size) {
      break;
    }
  }

  isoFile.flush();

  if (!readyInfo) {
    return null;
  }

  const movie: Movie = readyInfo;
  const videoTrack: Track | undefined = movie.videoTracks?.[0];
  const audioTrack: Track | undefined = movie.audioTracks?.[0];

  if (!videoTrack) {
    return null;
  }

  const timescale = videoTrack.timescale || movie.timescale || 1000;
  const trackDuration =
    videoTrack.samples_duration && videoTrack.timescale
      ? videoTrack.samples_duration / videoTrack.timescale
      : videoTrack.duration && videoTrack.timescale
        ? videoTrack.duration / videoTrack.timescale
        : movie.duration && movie.timescale
          ? movie.duration / movie.timescale
          : 0;

  const totalFrames = videoTrack.nb_samples || 0;
  const rawFps = trackDuration > 0 && totalFrames > 0 ? totalFrames / trackDuration : 30;
  const fps = Number.isFinite(rawFps) && rawFps > 0 ? Number(rawFps.toFixed(3)) : 30;

  let samples: Sample[] = [];
  try {
    samples = isoFile.getTrackSamplesInfo(videoTrack.id) || [];
  } catch {
    samples = videoTrack.samples || [];
  }

  const keyframeSet = new Set<number>();
  let syncCount = 0;

  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    if (s.is_sync) {
      syncCount += 1;
      const sampleScale = s.timescale || timescale;
      const ts = (s.cts ?? s.dts ?? 0) / sampleScale;
      if (Number.isFinite(ts) && ts >= 0) {
        keyframeSet.add(Number(ts.toFixed(6)));
      }
    }
  }

  const keyframes = Array.from(keyframeSet).sort((a, b) => a - b);
  const isAllIntra = samples.length > 0 && syncCount === samples.length;

  const width = videoTrack.video?.width || Math.round(videoTrack.track_width || 0);
  const height = videoTrack.video?.height || Math.round(videoTrack.track_height || 0);
  const codecRaw = videoTrack.codec || "Sconosciuto";

  return {
    width,
    height,
    codecRaw,
    codecLabel: formatFriendlyCodec(codecRaw),
    duration: Number(trackDuration.toFixed(6)),
    fps,
    totalFrames,
    keyframes,
    isAllIntra,
    hasAudio: Boolean(audioTrack),
    audioCodec: audioTrack?.codec,
  };
}
