import test from "node:test";
import assert from "node:assert/strict";
import { getCanonicalTrailingSlashRedirect, resolveLocalAssetUrl } from "./baseUrl";

test("getCanonicalTrailingSlashRedirect handles nested subpaths without trailing slash", () => {
  assert.equal(getCanonicalTrailingSlashRedirect("/"), null);
  assert.equal(getCanonicalTrailingSlashRedirect("/webapp/convertilo/"), null);
  assert.equal(getCanonicalTrailingSlashRedirect("/webapp/convertilo/index.html"), null);
  assert.equal(getCanonicalTrailingSlashRedirect("/webapp/convertilo"), "/webapp/convertilo/");
  assert.equal(getCanonicalTrailingSlashRedirect("/convertilo"), "/convertilo/");
});

test("resolveLocalAssetUrl resolves ./libs paths accurately for nested HTTP subpaths", () => {
  assert.equal(
    resolveLocalAssetUrl("./libs/ffmpeg-core.js", "http://serverweb/webapp/convertilo/"),
    "http://serverweb/webapp/convertilo/libs/ffmpeg-core.js"
  );
  assert.equal(
    resolveLocalAssetUrl("./libs/ffmpeg-core.wasm", "http://serverweb/webapp/convertilo"),
    "http://serverweb/webapp/convertilo/libs/ffmpeg-core.wasm"
  );
  assert.equal(
    resolveLocalAssetUrl("./libs/ffmpeg-core.js", "http://serverweb/webapp/convertilo/index.html"),
    "http://serverweb/webapp/convertilo/libs/ffmpeg-core.js"
  );
});
