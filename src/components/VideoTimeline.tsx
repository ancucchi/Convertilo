import { useCallback, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { formatTimecode } from "../utils/timecode";

interface VideoTimelineProps {
  duration: number;
  currentTime: number;
  inPoint: number;
  outPoint: number;
  keyframes: number[];
  isAllIntra: boolean;
  onSeek: (time: number) => void;
  onChangeIn: (time: number) => void;
  onChangeOut: (time: number) => void;
}

type DragTarget = "playhead" | "in" | "out" | null;

export function VideoTimeline({
  duration,
  currentTime,
  inPoint,
  outPoint,
  keyframes,
  isAllIntra,
  onSeek,
  onChangeIn,
  onChangeOut,
}: VideoTimelineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragTarget, setDragTarget] = useState<DragTarget>(null);

  const safeDuration = duration > 0 ? duration : 1;

  const toPercent = useCallback(
    (time: number) => {
      const clamped = Math.min(Math.max(0, time), safeDuration);
      return (clamped / safeDuration) * 100;
    },
    [safeDuration]
  );

  const timeFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || duration <= 0) return 0;
      const rect = el.getBoundingClientRect();
      const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
      return Number((ratio * duration).toFixed(6));
    },
    [duration]
  );

  const handleTrackPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragTarget("playhead");
    const targetTime = timeFromClientX(e.clientX);
    onSeek(targetTime);
  };

  const handleHandlePointerDown = (target: "in" | "out") => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (duration <= 0) return;
    trackRef.current?.setPointerCapture(e.pointerId);
    setDragTarget(target);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragTarget || duration <= 0) return;
    const t = timeFromClientX(e.clientX);
    if (dragTarget === "playhead") {
      onSeek(t);
    } else if (dragTarget === "in") {
      onChangeIn(Math.min(t, outPoint));
      onSeek(Math.min(t, outPoint));
    } else if (dragTarget === "out") {
      onChangeOut(Math.max(t, inPoint));
      onSeek(Math.max(t, inPoint));
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragTarget) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      setDragTarget(null);
    }
  };

  // Sample keyframe notches if very dense (e.g. All-Intra ProRes) so DOM stays crisp
  const visibleKeyframeNotches = useMemo(() => {
    if (duration <= 0 || keyframes.length === 0 || isAllIntra) {
      return [];
    }
    const maxMarkers = 140;
    if (keyframes.length <= maxMarkers) {
      return keyframes;
    }
    const step = Math.ceil(keyframes.length / maxMarkers);
    return keyframes.filter((_, index) => index % step === 0);
  }, [duration, keyframes, isAllIntra]);

  const rulerTicks = useMemo(() => {
    if (duration <= 0) return [0];
    const tickCount = 6;
    return Array.from({ length: tickCount + 1 }, (_, i) => (duration * i) / tickCount);
  }, [duration]);

  const inPercent = toPercent(inPoint);
  const outPercent = toPercent(outPoint);
  const playheadPercent = toPercent(currentTime);

  const rulerSliceEnd = duration < 20 ? 10 : 8;

  return (
    <div className="rounded-lg border border-[#262C38] bg-[#13161D] px-4 py-2.5">
      {/* Ruler timestamps */}
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums select-none">
        {rulerTicks.map((tick, idx) => (
          <span key={idx} className={idx % 2 === 1 ? "hidden sm:inline" : undefined}>
            {formatTimecode(tick).slice(0, rulerSliceEnd)}
          </span>
        ))}
      </div>

      {/* Main scrubbing track */}
      <div
        ref={trackRef}
        data-testid="nle-timeline-track"
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-12 w-full cursor-pointer select-none rounded-md border border-[#282F3D] bg-[#0B0D11] touch-none"
      >
        {/* Subtle keyframe notches along the top edge */}
        {visibleKeyframeNotches.map((kf, index) => (
          <span
            key={index}
            title={`Keyframe: ${formatTimecode(kf)}`}
            style={{ left: `${toPercent(kf)}%` }}
            className="pointer-events-none absolute top-0 h-2.5 w-px bg-amber-400/45"
          />
        ))}

        {/* Highlighted IN-OUT selection band */}
        <div
          data-testid="timeline-selection-range"
          style={{
            left: `${inPercent}%`,
            width: `${Math.max(0, outPercent - inPercent)}%`,
          }}
          className="pointer-events-none absolute inset-y-0 border-y-2 border-emerald-400/75 bg-emerald-500/15"
        />

        {/* IN Handle */}
        <button
          type="button"
          aria-label="Maniglia Punto IN"
          data-testid="handle-in"
          onPointerDown={handleHandlePointerDown("in")}
          style={{ left: `${inPercent}%` }}
          className="absolute inset-y-0 z-10 -ml-2 flex w-4 cursor-ew-resize items-center justify-center focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <span className="flex h-full w-1.5 flex-col items-center justify-between rounded-l bg-emerald-400 py-1 shadow">
            <span className="text-[9px] font-bold leading-none text-slate-950">I</span>
          </span>
        </button>

        {/* OUT Handle */}
        <button
          type="button"
          aria-label="Maniglia Punto OUT"
          data-testid="handle-out"
          onPointerDown={handleHandlePointerDown("out")}
          style={{ left: `${outPercent}%` }}
          className="absolute inset-y-0 z-10 -ml-2 flex w-4 cursor-ew-resize items-center justify-center focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <span className="flex h-full w-1.5 flex-col items-center justify-between rounded-r bg-emerald-400 py-1 shadow">
            <span className="text-[9px] font-bold leading-none text-slate-950">O</span>
          </span>
        </button>

        {/* Playhead needle */}
        <div
          data-testid="timeline-playhead"
          style={{ left: `${playheadPercent}%` }}
          className="pointer-events-none absolute inset-y-0 z-20 -ml-px w-0.5 bg-amber-400"
        >
          <div className=" -ml-[5px] -mt-1 h-2.5 w-3 rounded-t-sm bg-amber-400" />
        </div>
      </div>

      {/* Keyframe summary line */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
        <span>
          {isAllIntra
            ? `Codifica All-Intra: tutti i ${keyframes.length} fotogrammi sono keyframe`
            : keyframes.length > 0
              ? `${keyframes.length} keyframe rilevati (tacche ambra sulla timeline)`
              : "Scrubbing continuo attivo"}
        </span>
        <span className="font-mono text-emerald-300">
          Selezione: {formatTimecode(inPoint)} → {formatTimecode(outPoint)}
        </span>
      </div>
    </div>
  );
}
