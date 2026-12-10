import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { SONG_LIBRARY } from "./duo-assets";
import {
  buildCardUrl,
  decodeCardFromSearch,
  decodePortablePhotosFromHash,
  isCardLink,
} from "./duo-link";

// 1. All preset tracks point to bundled same-origin WAV files that exist on disk
for (const song of Object.values(SONG_LIBRARY)) {
  assert.ok(
    song.url.startsWith("/audio/"),
    `Expected local audio path for ${song.id}, got ${song.url}`,
  );
  const diskPath = resolve(process.cwd(), "public", song.url.replace(/^\//, ""));
  assert.ok(existsSync(diskPath), `Missing bundled audio file at ${diskPath}`);
}

// 2. Card URL roundtrip preserves chosen preset song + encoded photos + expiry + message
const sampleToken = "v:EAMAnQEqIAAgAD7VZKtQKCWjoqgIAQAaiWUAuwAWqYRAAP6kvLB_uD9QfxBiL3nuGn_AAA";
const futureExpiry = Date.now() + 3 * 86400000;
const urlStr = buildCardUrl({
  origin: "https://saniyag704-stack.github.io",
  songId: "midnight",
  photoTokens: [sampleToken, sampleToken],
  message: "Hey I am genuinely sorry.",
  expiresAt: futureExpiry,
});

const parsed = new URL(urlStr);
assert.equal(isCardLink(parsed.search), true);
const decoded = decodeCardFromSearch(parsed.search, parsed.hash);
assert.equal(decoded.songId, "midnight");
assert.equal(decoded.song.id, "midnight");
assert.equal(decoded.song.url, SONG_LIBRARY.midnight.url);
assert.equal(decoded.message, "Hey I am genuinely sorry.");
assert.equal(decoded.images.length, 2);
assert.ok(decoded.images[0].startsWith("data:image/webp;base64,"));

// 3. Query parameter fallback ?p=... still decodes photos if a share surface strips #hash into search
const decodedFromSearchP = decodeCardFromSearch(`?c=1&s=1&k=mc&p=${sampleToken}`);
assert.equal(decodedFromSearchP.songId, "golden_hour");
assert.equal(decodedFromSearchP.images.length, 1);
assert.equal(decodePortablePhotosFromHash(`#p=${sampleToken}`).length, 1);

// 4. Custom audio fallback preserves selected preset url + partner label
const customUrl = new URL(
  buildCardUrl({
    origin: "https://example.com",
    songId: "lofi",
    customAudioName: "Our Track",
    message: "Custom song note",
    expiresAt: futureExpiry,
  }),
);
const customDecoded = decodeCardFromSearch(customUrl.search, customUrl.hash);
assert.equal(customDecoded.songId, "lofi");
assert.equal(customDecoded.song.url, SONG_LIBRARY.lofi.url);
assert.equal(customDecoded.trackName, "Our Track");
assert.ok(customDecoded.song.name.includes("Our Track"));

console.log("ALL DUO LINK & AUDIO ASSET UNIT TESTS PASSED (4/4)");
