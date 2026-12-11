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

// 2. Card URL keeps compact photo tokens in query param (?p=...&e=...) so redirects/messengers preserve photos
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
assert.equal(parsed.hash, "", "Expected compact photo payload to travel safely in query string");
assert.ok(/[0-9a-z]$/i.test(urlStr), "URL must end cleanly with alphanumeric expiry token");
const decoded = decodeCardFromSearch(parsed.search, parsed.hash);
assert.equal(decoded.songId, "midnight");
assert.equal(decoded.song.id, "midnight");
assert.equal(decoded.song.url, SONG_LIBRARY.midnight.url);
assert.equal(decoded.message, "Hey I am genuinely sorry.");
assert.equal(decoded.images.length, 2);
assert.ok(decoded.images[0].startsWith("data:image/webp;base64,"));

// 3. Legacy hash (#p=...) still decodes cleanly and stray #_=_ hash does not shadow ?p=
const decodedLegacyHash = decodeCardFromSearch(`?c=1&s=1&k=mc`, `#p=${sampleToken}`);
assert.equal(decodedLegacyHash.songId, "golden_hour");
assert.equal(decodedLegacyHash.images.length, 1);
assert.equal(decodePortablePhotosFromHash(`#p=${sampleToken}`).length, 1);
const decodedWithStrayHash = decodeCardFromSearch(`?c=1&s=1&k=mc&p=${sampleToken}&e=z`, `#_=_`);
assert.equal(decodedWithStrayHash.images.length, 1);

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
