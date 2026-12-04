import type { VideoMetadata } from "../types/video";
import { formatFileSize, formatTimecode } from "../utils/timecode";
import { BrandApertureIcon, FolderOpenIcon, HelpCircleIcon } from "./Icons";

interface HeaderProps {
  metadata: VideoMetadata | null;
  isProcessing: boolean;
  isHelpMode?: boolean;
  onOpenFilePicker: () => void;
}

export function Header({ metadata, isProcessing, isHelpMode = false, onOpenFilePicker }: HeaderProps) {
  return (
    <header className="border-b border-[#262C38] bg-[#101319]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Single-element brand mark */}
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <BrandApertureIcon className="h-5 w-5 text-amber-400" />
          <span className="text-lg font-bold tracking-tight text-slate-100">Convertilo</span>
        </div>

        {/* Zone 2: Clean unboxed metadata summary */}
        <div className="hidden min-w-0 flex-1 items-center justify-center md:flex">
          {isHelpMode ? (
            <p className="text-xs text-slate-400 whitespace-nowrap">
              Guida utente e documentazione offline (copia di README.md)
            </p>
          ) : metadata ? (
            <div className="flex min-w-0 items-center gap-2.5 text-xs text-slate-400 tabular-nums">
              <span className="max-w-[260px] truncate font-medium text-slate-200" title={metadata.fileName}>
                {metadata.fileName}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="whitespace-nowrap">
                {metadata.width > 0 && metadata.height > 0
                  ? `${metadata.width}×${metadata.height}`
                  : "Risoluzione N/D"}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="whitespace-nowrap">{metadata.codecLabel}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="whitespace-nowrap font-mono">{metadata.fps.toFixed(2)} fps</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="whitespace-nowrap font-mono">{formatTimecode(metadata.duration)}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="whitespace-nowrap">{formatFileSize(metadata.fileSize)}</span>
            </div>
          ) : (
            <p className="text-xs text-slate-400 whitespace-nowrap">
              Ispezione, taglio ai keyframe e conversione iPhone .MOV / .MP4 offline nel browser
            </p>
          )}
        </div>

        {/* Zone 3: Top-right Help button (plus Cambia file when editing) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!isHelpMode && metadata && (
            <button
              type="button"
              onClick={onOpenFilePicker}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 rounded-lg border border-[#323A4A] bg-[#1A1F29] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-400/50 hover:bg-[#222836] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <FolderOpenIcon className="h-4 w-4 text-amber-400" />
              <span>Cambia file</span>
            </button>
          )}

          {isHelpMode ? (
            <a
              href="./"
              className="inline-flex items-center gap-2 rounded-lg border border-[#323A4A] bg-[#1A1F29] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-400/50 hover:bg-[#222836] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
            >
              <span>Torna all&apos;editor</span>
            </a>
          ) : (
            <a
              href="?help=1"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-[#323A4A] bg-[#1A1F29] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-400/50 hover:bg-[#222836] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
            >
              <HelpCircleIcon className="h-4 w-4 text-amber-400" />
              <span>Help</span>
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
