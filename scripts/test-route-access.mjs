import test from "node:test";
import assert from "node:assert/strict";
import {
  authDestination,
  guestFallback,
  isAuthRestrictedPath as gated,
} from "../src/lib/routeAccess.ts";

test("account and ambassador pages require a session, including nested and static links", () => {
  for (const path of [
    "/ambassador",
    "/ambassador/",
    "/ambassador/apply",
    "/ambassador/leaderboard",
    "/settings",
    "/profile?modal=badges",
    "/library/following",
    "/notification",
    "/pricing",
    "/premium",
    "/setup",
    "/auth/setup",
    "/new-story",
    "/edit-story/book",
    "/pen",
    "/my-stories",
    "/downloads",
    "/story/book/read/",
  ])
    assert(gated(path), path);
});
test("public discovery, community, support, authentication and payment returns stay available", () => {
  for (const path of [
    "/home",
    "/story/book",
    "/community",
    "/leaderboard",
    "/support",
    "/premium/callback?reference=abc",
    "/auth/onboarding",
    "/auth/otp",
    "/r/link",
    "/search",
    "/privacy",
    "/terms",
    "/profiled",
  ])
    assert(!gated(path), path);
});
test("offline library and reading work without exposing account pages", () => {
  for (const path of [
    "/library?tab=downloads",
    "/downloads",
    "/story/book/read/",
  ])
    assert(!gated(path, true));
  for (const path of ["/library/following", "/ambassador", "/settings"])
    assert(gated(path, true));
});

test("login resumes local destinations including exact reader positions", () => {
  const origin = "https://storytime.test";
  for (const path of [
    "/story/book/read?episodeId=a%2Fb&mode=listen#p4",
    "/library?tab=saved",
    "/ambassador/dashboard#stats",
    "/pen",
    "/notification",
    "/story?id=abc&mode=read&chapterId=22",
  ]) {
    assert.equal(authDestination(origin + path, origin), path);
  }
  for (const path of [
    "//other.test/library",
    "https://other.test/pen",
    "javascript:alert(1)",
    "/auth/login",
    "/home",
    "/story?id=book",
    "/library/../home",
    "//storytime.test//other.test/pen",
  ]) {
    assert.equal(authDestination(path, origin), null);
  }
});

test("reader dismissals return to public details and offline reading stays available", () => {
  assert.equal(guestFallback("/story/book/read/"), "/story/book");
  assert.equal(guestFallback("/story?mode=read&id=a%26b"), "/story?id=a%26b");
  assert.equal(guestFallback("/library"), "/home");
  assert(!gated("/story?id=abc&mode=read", true));
  assert(!gated("/story?id=abc&mode=details"));
});
