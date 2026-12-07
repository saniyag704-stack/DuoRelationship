import assert from "node:assert/strict";
import { splitDuoGalleryMedia } from "./duo-assets";

const images = Array.from({ length: 6 }, (_, index) => ({
  url: `https://example.com/memory-${index + 1}.jpg`,
  type: "image" as const,
}));
const video = { url: "https://example.com/memory-video.mp4", type: "video" as const };
const gallery = splitDuoGalleryMedia([images[0], video, ...images.slice(1)]);

assert.deepEqual(
  gallery.imageUrls,
  images.map((image) => image.url),
);
assert.equal(gallery.video?.url, video.url);
