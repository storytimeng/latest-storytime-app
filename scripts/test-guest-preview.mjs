import test from "node:test";
import assert from "node:assert/strict";
import {
  guestReadTarget,
  previewAfterDismiss,
} from "../src/lib/guestPreview.ts";
import { isAuthRestrictedPath as gated } from "../src/lib/routeAccess.ts";

const sample = "/story?id=book&mode=preview",
  current = "https://storytime.test/story/book";
test("guest Read and the opening part go straight to a public excerpt", () => {
  assert.equal(guestReadTarget("book"), sample);
  assert.equal(guestReadTarget("book", undefined, "ch1", "read"), sample);
  assert.equal(guestReadTarget("book", "ep1", "ep1"), sample);
  assert.equal(gated(sample), false);
  assert(gated("/story/book/read"));
  assert(gated("/story?id=book&mode=read"));
});
test("later parts and listening still gate full access, with a sample after Keep browsing", () => {
  assert.equal(guestReadTarget("book", "ep2", "ep1"), null);
  assert.equal(guestReadTarget("book", undefined, "ep1", "listen"), null);
  for (const route of [
    "/story/book/read?chapterId=2",
    "/story/book/read/?mode=listen",
    "/story?id=book&mode=read&episodeId=2",
  ]) {
    assert.equal(previewAfterDismiss(route, current), sample);
    assert.equal(
      previewAfterDismiss(route, "https://storytime.test" + sample),
      null,
    );
  }
});
test("unrelated auth prompts never open a sample", () => {
  for (const route of [
    null,
    "/pen",
    "/library",
    "/story/book",
    "//example.test/story/book/read",
    "/story?id=book",
  ])
    assert.equal(previewAfterDismiss(route, current), null);
});
