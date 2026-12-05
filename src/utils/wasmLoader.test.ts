import test from "node:test";
import assert from "node:assert/strict";
import { hasGzipMagic, hasWasmMagic, unpackLocalWasmBytes } from "./wasmLoader";

test("unpackLocalWasmBytes decompresses gzipped WASM payload and verifies WASM header", async () => {
  const fakeWasm = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x42]);
  const compressedStream = new Blob([fakeWasm]).stream().pipeThrough(new CompressionStream("gzip"));
  const compressedBytes = new Uint8Array(await new Response(compressedStream).arrayBuffer());

  assert.equal(hasGzipMagic(compressedBytes), true);
  assert.equal(hasWasmMagic(fakeWasm), true);

  const unpacked = await unpackLocalWasmBytes(compressedBytes);
  assert.deepEqual(unpacked, fakeWasm);
});

test("unpackLocalWasmBytes accepts already-unpacked raw WASM bytes and rejects invalid payloads", async () => {
  const rawWasm = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
  const unpacked = await unpackLocalWasmBytes(rawWasm);
  assert.deepEqual(unpacked, rawWasm);

  await assert.rejects(
    () => unpackLocalWasmBytes(new Uint8Array([0x3c, 0x21, 0x44, 0x4f])),
    /non è valido/
  );
});
