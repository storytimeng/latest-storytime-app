import assert from "node:assert/strict";
import test from "node:test";
import { coverWindow } from "../lib/coverWindow.ts";
import { cacheableCover } from "../lib/publicImageCache.ts";

test("a partial card counts as visible and five more covers load ahead", () => {
  assert.equal(coverWindow(0, 390, 176), 8);
  assert.equal(coverWindow(352, 390, 176), 10);
  assert.equal(coverWindow(0, 1180, 236), 10);
  assert.equal(coverWindow(-40, 390, 176), 8);
});

test("public versioned covers and Next variants qualify for caching", () => {
  const origin = "https://storytime.ng";
  const check = (src) => cacheableCover(new URL(src), origin);
  const cover =
    "https://res.cloudinary.com/demo/image/upload/v123/story-images/story_random.jpg";
  const optimized = (src) =>
    origin + "/_next/image?url=" + encodeURIComponent(src) + "&w=384&q=75";
  assert(check(cover));
  assert(check(optimized(cover)));
  for (const url of [
    cover.replace("/v123", ""),
    cover + "?token=x",
    cover.replace("upload", "authenticated"),
    cover.replace(
      "random",
      "e8f5fa14-4bfe-4d12-b64e-83a0e438de90_1700000000000",
    ),
    "https://example.com/image.jpg",
  ]) {
    assert(!check(url));
    assert(!check(optimized(url)));
  }
});
