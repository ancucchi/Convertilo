export function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00:00.000";
  }

  const totalMs = Math.round(seconds * 1000);
  const ms = totalMs % 1000;
  const totalSeconds = Math.floor(totalMs / 1000);
  const secs = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const mins = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  const hh = String(hours).padStart(2, "0");
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  const mmm = String(ms).padStart(3, "0");

  return `${hh}:${mm}:${ss}.${mmm}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const decimals = unitIndex === 0 ? 0 : unitIndex === 1 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[unitIndex]}`;
}

export function stepFrame(
  currentTime: number,
  direction: -1 | 1,
  fps: number,
  duration: number
): number {
  const safeDuration = Math.max(0, Number.isFinite(duration) ? duration : 0);
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const safeCurrent = Math.min(Math.max(0, Number.isFinite(currentTime) ? currentTime : 0), safeDuration);
  const frameDuration = 1 / safeFps;
  const next = safeCurrent + direction * frameDuration;
  return Number(Math.min(Math.max(0, next), safeDuration).toFixed(6));
}

export function findAdjacentKeyframe(
  keyframes: number[],
  currentTime: number,
  direction: -1 | 1,
  epsilon = 0.02
): number | null {
  if (!keyframes || keyframes.length === 0) {
    return null;
  }

  const safeCurrent = Number.isFinite(currentTime) ? currentTime : 0;

  if (direction === 1) {
    for (let i = 0; i < keyframes.length; i += 1) {
      if (keyframes[i] > safeCurrent + epsilon) {
        return keyframes[i];
      }
    }
    return null;
  }

  for (let i = keyframes.length - 1; i >= 0; i -= 1) {
    if (keyframes[i] < safeCurrent - epsilon) {
      return keyframes[i];
    }
  }
  return null;
}

export function clampInOut(
  inPoint: number,
  outPoint: number,
  duration: number
): { inPoint: number; outPoint: number } {
  const safeDuration = Math.max(0, Number.isFinite(duration) ? duration : 0);
  const safeIn = Math.min(Math.max(0, Number.isFinite(inPoint) ? inPoint : 0), safeDuration);
  const safeOut = Math.min(Math.max(safeIn, Number.isFinite(outPoint) ? outPoint : safeDuration), safeDuration);
  return {
    inPoint: Number(safeIn.toFixed(6)),
    outPoint: Number(safeOut.toFixed(6)),
  };
}

export function formatFriendlyCodec(codecRaw: string): string {
  const normalized = (codecRaw || "").toLowerCase();
  if (normalized.startsWith("hvc1") || normalized.startsWith("hev1")) {
    return `HEVC / H.265 (${codecRaw})`;
  }
  if (normalized.startsWith("avc1") || normalized.startsWith("avc3")) {
    return `H.264 / AVC (${codecRaw})`;
  }
  if (normalized.startsWith("apch") || normalized.startsWith("apcn") || normalized.startsWith("apcs") || normalized.startsWith("apco") || normalized.startsWith("ap4h") || normalized.startsWith("ap4x")) {
    return `Apple ProRes (${codecRaw})`;
  }
  if (normalized.startsWith("av01")) {
    return `AV1 (${codecRaw})`;
  }
  if (normalized.startsWith("vp09")) {
    return `VP9 (${codecRaw})`;
  }
  return codecRaw ? codecRaw : "Sconosciuto";
}
