export interface SavePickerHandle {
  kind: "fs-access";
  handle: FileSystemFileHandle;
  suggestedName: string;
}

export interface SavePickerFallback {
  kind: "download-fallback";
  suggestedName: string;
}

export type PreparedSaveTarget = SavePickerHandle | SavePickerFallback;

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: Array<{
    description?: string;
    accept: Record<string, string[]>;
  }>;
}

type ShowSaveFilePickerFn = (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandle>;

export async function prepareSaveLocation(
  suggestedName: string,
  extension: string,
  mimeType: string
): Promise<PreparedSaveTarget | null> {
  const win = window as Window & { showSaveFilePicker?: ShowSaveFilePickerFn };

  if (typeof win.showSaveFilePicker === "function") {
    try {
      const acceptExt = extension.startsWith(".") ? extension : `.${extension}`;
      const handle = await win.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: extension === "mov" ? "Video QuickTime (.mov)" : "Video MP4 (.mp4)",
            accept: {
              [mimeType]: [acceptExt],
            },
          },
        ],
      });
      return {
        kind: "fs-access",
        handle,
        suggestedName: handle.name || suggestedName,
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        // User explicitly cancelled the Save As dialog
        return null;
      }
      // SecurityError over plain HTTP or unsupported context: fallback gracefully
      return {
        kind: "download-fallback",
        suggestedName,
      };
    }
  }

  return {
    kind: "download-fallback",
    suggestedName,
  };
}

export async function commitSaveTarget(target: PreparedSaveTarget, blob: Blob): Promise<string> {
  if (target.kind === "fs-access") {
    const writable = await target.handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return target.handle.name || target.suggestedName;
  }

  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = target.suggestedName;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return target.suggestedName;
}
