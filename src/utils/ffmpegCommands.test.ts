import test from "node:test";
import assert from "node:assert/strict";
import { buildExportFilename, buildFfmpegArgs } from "./ffmpegCommands";

test("buildExportFilename preserves original extension only for lossless trim", () => {
  assert.deepEqual(buildExportFilename("IMG_1234.MOV", "full-h264"), {
    filename: "IMG_1234_H264.mp4",
    extension: "mp4",
    mimeType: "video/mp4",
  });
  assert.deepEqual(buildExportFilename("IMG_1234.MOV", "trim-h264"), {
    filename: "IMG_1234_selezione_H264.mp4",
    extension: "mp4",
    mimeType: "video/mp4",
  });
  assert.deepEqual(buildExportFilename("IMG_1234.MOV", "trim-lossless"), {
    filename: "IMG_1234_selezione_originale.mov",
    extension: "mov",
    mimeType: "video/quicktime",
  });
  assert.deepEqual(buildExportFilename("clip.mp4", "trim-lossless"), {
    filename: "clip_selezione_originale.mp4",
    extension: "mp4",
    mimeType: "video/mp4",
  });
});

test("buildFfmpegArgs generates exact high-quality H.264 and lossless stream copy args", () => {
  const fullArgs = buildFfmpegArgs({
    inputName: "input.mov",
    outputName: "out.mp4",
    mode: "full-h264",
  });
  assert.ok(fullArgs.includes("libx264"));
  assert.equal(fullArgs[fullArgs.indexOf("-crf") + 1], "14");
  assert.equal(fullArgs[fullArgs.indexOf("-preset") + 1], "slow");
  assert.equal(fullArgs[fullArgs.indexOf("-pix_fmt") + 1], "yuv420p");
  assert.equal(fullArgs[fullArgs.indexOf("-movflags") + 1], "+faststart");
  assert.equal(fullArgs[fullArgs.indexOf("-c:a") + 1], "aac");
  assert.equal(fullArgs[fullArgs.indexOf("-b:a") + 1], "320k");

  const trimArgs = buildFfmpegArgs({
    inputName: "input.mov",
    outputName: "out.mp4",
    mode: "trim-h264",
    inTime: 2.5,
    outTime: 7.5,
  });
  assert.equal(trimArgs[0], "-ss");
  assert.equal(trimArgs[1], "2.500000");
  assert.equal(trimArgs[trimArgs.indexOf("-t") + 1], "5.000000");

  const copyArgs = buildFfmpegArgs({
    inputName: "input.mov",
    outputName: "out.mov",
    mode: "trim-lossless",
    inTime: 1.0,
    outTime: 4.0,
  });
  assert.equal(copyArgs[copyArgs.indexOf("-c") + 1], "copy");
  assert.equal(copyArgs[copyArgs.indexOf("-avoid_negative_ts") + 1], "make_zero");
  assert.ok(!copyArgs.includes("libx264"));
});
