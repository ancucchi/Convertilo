export const APP_VERSION = "2.3";
export const BUILD_DATE = "3 dicembre 2026";
export const GITHUB_URL = "https://github.com/ancucchi/Convertilo";

export const FFMPEG_CORE_LOCAL_PATH = "./libs/ffmpeg-core.js";
export const FFMPEG_WASM_LOCAL_PATH = "./libs/ffmpeg-core.wasm.bin";

export interface ShortcutHint {
  keys: string;
  label: string;
}

export const KEYBOARD_SHORTCUTS: ShortcutHint[] = [
  { keys: "Spazio", label: "Play / Pausa" },
  { keys: "I", label: "Imposta IN" },
  { keys: "O", label: "Imposta OUT" },
  { keys: "← / →", label: "Frame prec. / succ." },
  { keys: "Shift + ← / →", label: "Keyframe prec. / succ." },
];
