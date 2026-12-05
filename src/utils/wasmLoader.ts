const GZIP_MAGIC_0 = 0x1f;
const GZIP_MAGIC_1 = 0x8b;
const WASM_MAGIC = [0x00, 0x61, 0x73, 0x6d] as const;

export function hasGzipMagic(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === GZIP_MAGIC_0 && bytes[1] === GZIP_MAGIC_1;
}

export function hasWasmMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === WASM_MAGIC[0] &&
    bytes[1] === WASM_MAGIC[1] &&
    bytes[2] === WASM_MAGIC[2] &&
    bytes[3] === WASM_MAGIC[3]
  );
}

export async function unpackLocalWasmBytes(rawBytes: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  let wasmBytes: Uint8Array<ArrayBuffer>;

  if (hasGzipMagic(rawBytes)) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error(
        "Questo browser non supporta DecompressionStream('gzip'). Aggiorna Chrome, Edge, Firefox o Safari."
      );
    }
    const copy = new Uint8Array(rawBytes);
    const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("gzip"));
    const decompressedBuffer = await new Response(stream).arrayBuffer();
    wasmBytes = new Uint8Array(decompressedBuffer);
  } else {
    wasmBytes = new Uint8Array(rawBytes);
  }

  if (!hasWasmMagic(wasmBytes)) {
    throw new Error("Il binario FFmpeg WebAssembly locale non è valido o risulta danneggiato.");
  }

  return wasmBytes;
}

export async function loadLocalWasmBlobUrl(wasmHref: string): Promise<string> {
  const response = await fetch(wasmHref);
  if (!response.ok) {
    throw new Error(
      `Impossibile caricare il binario FFmpeg locale (${response.status} ${response.statusText}) da ${wasmHref}.`
    );
  }

  const rawBuffer = await response.arrayBuffer();
  const wasmBytes = await unpackLocalWasmBytes(new Uint8Array(rawBuffer));
  const blob = new Blob([wasmBytes], { type: "application/wasm" });
  return URL.createObjectURL(blob);
}
