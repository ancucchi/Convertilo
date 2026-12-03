import { useState } from "react";
import type { ExportMode, ProcessingState } from "../types/video";
import {
  AlertIcon,
  CheckCircleIcon,
  FilmExportIcon,
  LosslessIcon,
  ScissorsIcon,
  TerminalIcon,
} from "./Icons";

interface ExportActionsProps {
  disabled: boolean;
  selectionValid: boolean;
  originalExtension: string;
  processing: ProcessingState;
  onExport: (mode: ExportMode) => void;
  onAbort: () => void;
  onDismissStatus: () => void;
}

export function ExportActions({
  disabled,
  selectionValid,
  originalExtension,
  processing,
  onExport,
  onAbort,
  onDismissStatus,
}: ExportActionsProps) {
  const [showLogs, setShowLogs] = useState(false);

  const isBusy =
    processing.status === "loading-engine" ||
    processing.status === "writing-input" ||
    processing.status === "processing" ||
    processing.status === "saving";

  const extUpper = originalExtension.toUpperCase();

  return (
    <section aria-label="Azioni di esportazione" className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {/* Button 1: Salva tutto in MP4/H264 */}
        <button
          type="button"
          disabled={disabled || isBusy}
          onClick={() => onExport("full-h264")}
          className="group flex flex-col items-start justify-between rounded-xl border border-blue-500/40 bg-blue-600/15 p-4 text-left transition-colors hover:border-blue-400 hover:bg-blue-600/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <div className="flex w-full items-center justify-between gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500 text-white shrink-0">
              <FilmExportIcon className="h-4.5 w-4.5" />
            </span>
            <span className="font-mono text-[11px] font-medium text-blue-300">
              CRF 14 · slow
            </span>
          </div>
          <div className="mt-3">
            <div className="text-sm font-bold text-slate-100">
              Salva tutto in MP4/H264
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Converte l&apos;intero video in MP4 H.264 ad altissima fedeltà con audio AAC 320 kbps.
            </p>
          </div>
        </button>

        {/* Button 2: Salva selezione (IN-OUT) in MP4/H264 */}
        <button
          type="button"
          disabled={disabled || isBusy || !selectionValid}
          onClick={() => onExport("trim-h264")}
          className="group flex flex-col items-start justify-between rounded-xl border border-indigo-500/40 bg-indigo-600/15 p-4 text-left transition-colors hover:border-indigo-400 hover:bg-indigo-600/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <div className="flex w-full items-center justify-between gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500 text-white shrink-0">
              <ScissorsIcon className="h-4.5 w-4.5" />
            </span>
            <span className="font-mono text-[11px] font-medium text-indigo-300">
              IN–OUT · CRF 14
            </span>
          </div>
          <div className="mt-3">
            <div className="text-sm font-bold text-slate-100">
              Salva selezione (IN-OUT) in MP4/H264
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Ritaglia al fotogramma tra IN e OUT e ricodifica in MP4 H.264 qualità master.
            </p>
          </div>
        </button>

        {/* Button 3: Salva selezione (IN-OUT) formato originale (Senza perdite) */}
        <button
          type="button"
          disabled={disabled || isBusy || !selectionValid}
          onClick={() => onExport("trim-lossless")}
          className="group flex flex-col items-start justify-between rounded-xl border border-emerald-500/45 bg-emerald-600/15 p-4 text-left transition-colors hover:border-emerald-400 hover:bg-emerald-600/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <div className="flex w-full items-center justify-between gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 shrink-0">
              <LosslessIcon className="h-4.5 w-4.5" />
            </span>
            <span className="font-mono text-[11px] font-medium text-emerald-300">
              -c copy · {extUpper}
            </span>
          </div>
          <div className="mt-3">
            <div className="text-sm font-bold text-slate-100">
              Salva selezione (IN-OUT) formato originale (Senza perdite)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Taglio istantaneo senza ricodifica mantenendo contenitore {extUpper} e flussi 1:1.
            </p>
          </div>
        </button>
      </div>

      {/* Real-time progress bar & status log */}
      {processing.status !== "idle" && (
        <div
          data-testid="processing-panel"
          className="rounded-xl border border-[#262C38] bg-[#13161D] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {processing.status === "completed" && (
                <CheckCircleIcon className="h-5 w-5 text-emerald-400 shrink-0" />
              )}
              {processing.status === "error" && (
                <AlertIcon className="h-5 w-5 text-red-400 shrink-0" />
              )}
              <span className="text-sm font-semibold text-slate-100">
                {processing.message}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-amber-400 tabular-nums">
                {processing.progress}%
              </span>

              {isBusy && (
                <button
                  type="button"
                  onClick={onAbort}
                  className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20"
                >
                  Annulla
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowLogs((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#2C3444] bg-[#191E28] px-3 py-1 text-xs font-medium text-slate-300 transition-colors hover:text-white"
              >
                <TerminalIcon className="h-3.5 w-3.5" />
                <span>{showLogs ? "Nascondi log" : "Mostra log"}</span>
              </button>

              {!isBusy && (
                <button
                  type="button"
                  onClick={onDismissStatus}
                  className="rounded-md border border-[#2C3444] bg-[#191E28] px-3 py-1 text-xs font-medium text-slate-300 transition-colors hover:text-white"
                >
                  Chiudi
                </button>
              )}
            </div>
          </div>

          {/* Progress track */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#0B0D11]">
            <div
              role="progressbar"
              aria-valuenow={processing.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{ width: `${processing.progress}%` }}
              className={`h-full transition-all duration-200 ${
                processing.status === "error"
                  ? "bg-red-500"
                  : processing.status === "completed"
                    ? "bg-emerald-400"
                    : "bg-amber-400"
              }`}
            />
          </div>

          {processing.errorDetail && (
            <p className="mt-2.5 text-xs text-red-300">{processing.errorDetail}</p>
          )}

          {processing.outputFileName && processing.status === "completed" && (
            <p className="mt-2.5 text-xs text-emerald-300">
              File salvato con successo: <span className="font-mono">{processing.outputFileName}</span>
              {" · "}
              <span className="text-slate-300">
                Il file video resta aperto: puoi impostare altri punti IN/OUT o eseguire un nuovo salvataggio.
              </span>
            </p>
          )}

          {showLogs && (
            <div className="nle-scroll mt-3 max-h-48 overflow-y-auto rounded-lg border border-[#262C38] bg-[#0B0D11] p-3 font-mono text-[11px] leading-relaxed text-slate-400">
              {processing.logs.length > 0 ? (
                processing.logs.map((line, i) => (
                  <div key={i} className="break-all">
                    {line}
                  </div>
                ))
              ) : (
                <div>Nessun messaggio di log disponibile.</div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
