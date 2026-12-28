import test from "node:test";
import assert from "node:assert/strict";
import { isAuthRestrictedPath as gated } from "../src/lib/routeAccess.ts";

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
