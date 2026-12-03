import { useState, type DragEvent } from "react";
import { UploadFilmIcon } from "./Icons";

interface DropZoneProps {
  onFileSelected: (file: File) => void;
  onOpenFilePicker: () => void;
  errorMessage: string | null;
}

export function DropZone({ onFileSelected, onOpenFilePicker, errorMessage }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <section
      aria-label="Caricamento file video"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`mx-auto flex w-full max-w-4xl flex-col items-center justify-center rounded-xl border-2 border-dashed px-8 py-16 text-center transition-colors ${
        isDragging
          ? "border-amber-400 bg-amber-500/10"
          : "border-[#2A3140] bg-[#13161D] hover:border-[#3A4357]"
      }`}
    >
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-xl border border-[#262C38] bg-[#191E28] text-amber-400">
        <UploadFilmIcon className="h-8 w-8" />
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-slate-100 [text-wrap:balance]">
        Trascina qui un video iPhone .MOV o .MP4
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
        Elaborazione 100% locale nel browser senza caricamenti su server esterni. Supporta file HEVC / H.265,
        H.264 e Apple ProRes con navigazione precisa per fotogrammi e keyframe.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={onOpenFilePicker}
          className="inline-flex items-center gap-2.5 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap"
        >
          Seleziona file .MOV / .MP4
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
        <span>Formati supportati: .MOV, .MP4</span>
        <span aria-hidden="true">·</span>
        <span>Codifica H.264 CRF 14</span>
        <span aria-hidden="true">·</span>
        <span>Taglio senza perdite (-c copy)</span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-6 max-w-lg rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300"
        >
          {errorMessage}
        </div>
      )}
    </section>
  );
}
