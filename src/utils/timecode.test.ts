import test from "node:test";
import assert from "node:assert/strict";
import {
  formatTimecode,
  formatFileSize,
  stepFrame,
  findAdjacentKeyframe,
  clampInOut,
  formatFriendlyCodec,
} from "./timecode";

test("formatTimecode formats hours, minutes, seconds, and milliseconds", () => {
  assert.equal(formatTimecode(0), "00:00:00.000");
  assert.equal(formatTimecode(1.5), "00:00:01.500");
  assert.equal(formatTimecode(3661.234), "01:01:01.234");
  assert.equal(formatTimecode(-5), "00:00:00.000");
  assert.equal(formatTimecode(Number.NaN), "00:00:00.000");
});

test("formatFileSize formats bytes cleanly", () => {
  assert.equal(formatFileSize(512), "512 B");
  assert.equal(formatFileSize(1536), "1.5 KB");
  assert.equal(formatFileSize(10485760), "10.00 MB");
});

test("stepFrame moves forward and backward by exact 1/fps increments and clamps", () => {
  const next = stepFrame(1.0, 1, 25, 10);
  assert.equal(next, 1.04);
  const prev = stepFrame(1.04, -1, 25, 10);
  assert.equal(prev, 1.0);
  assert.equal(stepFrame(0.01, -1, 30, 10), 0);
  assert.equal(stepFrame(9.99, 1, 30, 10), 10);
});

test("findAdjacentKeyframe finds exact previous and next keyframes with epsilon tolerance", () => {
  const keyframes = [0, 2.0, 4.0, 6.0, 8.0];
  assert.equal(findAdjacentKeyframe(keyframes, 0, 1), 2.0);
  assert.equal(findAdjacentKeyframe(keyframes, 2.005, 1), 4.0);
  assert.equal(findAdjacentKeyframe(keyframes, 2.005, -1), 0);
  assert.equal(findAdjacentKeyframe(keyframes, 3.5, -1), 2.0);
  assert.equal(findAdjacentKeyframe(keyframes, 0, -1), null);
  assert.equal(findAdjacentKeyframe(keyframes, 8.0, 1), null);
});

test("clampInOut maintains 0 <= in <= out <= duration", () => {
  assert.deepEqual(clampInOut(-2, 15, 10), { inPoint: 0, outPoint: 10 });
  assert.deepEqual(clampInOut(6, 4, 10), { inPoint: 6, outPoint: 6 });
  assert.deepEqual(clampInOut(2.5, 7.5, 10), { inPoint: 2.5, outPoint: 7.5 });
});

test("formatFriendlyCodec maps iPhone codecs cleanly", () => {
  assert.equal(formatFriendlyCodec("hvc1.1.6.L123.90"), "HEVC / H.265 (hvc1.1.6.L123.90)");
  assert.equal(formatFriendlyCodec("avc1.640028"), "H.264 / AVC (avc1.640028)");
  assert.equal(formatFriendlyCodec("apch"), "Apple ProRes (apch)");
});
