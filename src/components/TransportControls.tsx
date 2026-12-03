import { formatTimecode } from "../utils/timecode";
import {
  KeyframeNextIcon,
  KeyframePrevIcon,
  MarkInIcon,
  MarkOutIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  StepBackIcon,
  StepForwardIcon,
} from "./Icons";

interface TransportControlsProps {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  inPoint: number;
  outPoint: number;
  hasKeyframes: boolean;
  onTogglePlay: () => void;
  onStepFrame: (direction: -1 | 1) => void;
  onJumpKeyframe: (direction: -1 | 1) => void;
  onSetIn: () => void;
  onSetOut: () => void;
  onResetInOut: () => void;
  onSeekToIn: () => void;
  onSeekToOut: () => void;
}

export function TransportControls({
  currentTime,
  duration,
  isPlaying,
  inPoint,
  outPoint,
  hasKeyframes,
  onTogglePlay,
  onStepFrame,
  onJumpKeyframe,
  onSetIn,
  onSetOut,
  onResetInOut,
  onSeekToIn,
  onSeekToOut,
}: TransportControlsProps) {
  const selectionDuration = Math.max(0, outPoint - inPoint);

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border border-[#262C38] bg-[#13161D] px-4 py-3">
      {/* Row 1: Timecode + 5 Transport Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2 whitespace-nowrap tabular-nums">
          <span
            data-testid="current-timecode"
            className="font-mono text-lg font-bold tracking-tight text-amber-400"
          >
            {formatTimecode(currentTime)}
          </span>
          <span className="font-mono text-xs text-slate-500">
            / {formatTimecode(duration)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => onJumpKeyframe(-1)}
            disabled={!hasKeyframes}
            title="Keyframe precedente (Shift + Freccia sinistra)"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2C3444] bg-[#191E28] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:bg-[#212734] focus-visible:outline-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <KeyframePrevIcon className="h-3.5 w-3.5 text-amber-400" />
            <span>Keyframe prec.</span>
          </button>

          <button
            type="button"
            onClick={() => onStepFrame(-1)}
            title="Frame precedente (Freccia sinistra)"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2C3444] bg-[#191E28] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-[#212734] focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap"
          >
            <StepBackIcon className="h-3.5 w-3.5" />
            <span>Frame prec.</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pausa" : "Play"}
            title="Play / Pausa (Spazio)"
            className="inline-flex min-w-[90px] items-center justify-center gap-1.5 rounded-md bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
          >
            {isPlaying ? (
              <>
                <PauseIcon className="h-3.5 w-3.5" />
                <span>Pausa</span>
              </>
            ) : (
              <>
                <PlayIcon className="h-3.5 w-3.5" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onStepFrame(1)}
            title="Frame successivo (Freccia destra)"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2C3444] bg-[#191E28] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-[#212734] focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap"
          >
            <span>Frame succ.</span>
            <StepForwardIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onJumpKeyframe(1)}
            disabled={!hasKeyframes}
            title="Keyframe successivo (Shift + Freccia destra)"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2C3444] bg-[#191E28] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:bg-[#212734] focus-visible:outline-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <span>Keyframe succ.</span>
            <KeyframeNextIcon className="h-3.5 w-3.5 text-amber-400" />
          </button>
        </div>
      </div>

      {/* Row 2: IN / OUT Range Controls & Selection Duration */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2430] pt-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onSetIn}
              title="Imposta Punto IN al timecode corrente (tasto I)"
              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap"
            >
              <MarkInIcon className="h-3.5 w-3.5" />
              <span>Punto IN (Inizio)</span>
            </button>

            <button
              type="button"
              onClick={onSeekToIn}
              title="Vai al Punto IN"
              className="rounded-md border border-[#2C3444] bg-[#0B0D11] px-2 py-1.5 font-mono text-xs text-emerald-300 hover:border-emerald-400/50 tabular-nums whitespace-nowrap"
            >
              {formatTimecode(inPoint)}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onSetOut}
              title="Imposta Punto OUT al timecode corrente (tasto O)"
              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap"
            >
              <MarkOutIcon className="h-3.5 w-3.5" />
              <span>Punto OUT (Fine)</span>
            </button>

            <button
              type="button"
              onClick={onSeekToOut}
              title="Vai al Punto OUT"
              className="rounded-md border border-[#2C3444] bg-[#0B0D11] px-2 py-1.5 font-mono text-xs text-emerald-300 hover:border-emerald-400/50 tabular-nums whitespace-nowrap"
            >
              {formatTimecode(outPoint)}
            </button>
          </div>

          <button
            type="button"
            onClick={onResetInOut}
            title="Ripristina selezione completa"
            aria-label="Ripristina selezione IN-OUT"
            className="inline-flex items-center justify-center rounded-md border border-[#2C3444] bg-[#191E28] p-1.5 text-xs text-slate-300 transition-colors hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap"
          >
            <ResetIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
          Durata selezione:{" "}
          <span data-testid="selection-duration" className="font-mono font-semibold text-slate-100">
            {formatTimecode(selectionDuration)}
          </span>
        </div>
      </div>
    </div>
  );
}
