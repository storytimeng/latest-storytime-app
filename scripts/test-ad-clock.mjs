// Run with node --experimental-strip-types --test scripts/test-ad-clock.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { observeAd } from "../components/reusables/adClock.ts";
test("viewability, visibility changes, visible rotation time and expiry", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 10000 });
  t.mock.method(performance, "now", () => Date.now());
  globalThis.window = globalThis;
  globalThis.document = new EventTarget();
  let report;
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      report = (ratio) =>
        cb([{ intersectionRatio: ratio, isIntersecting: ratio > 0 }]);
    }
    observe() {}
    disconnect() {}
  };
  const tick = (ms) => t.mock.timers.tick(ms);
  let views = 0,
    rotations = 0;
  const watch = (end) =>
    observeAd(
      {},
      5,
      Date.now() + end,
      () => views++,
      () => rotations++,
    );
  const staticAd = observeAd(
    {},
    undefined,
    Date.now() + 120000,
    () => views++,
    () => rotations++,
  );
  report(1);
  tick(60000);
  assert.equal(rotations, 0);
  assert.equal(views, 1);
  staticAd();
  views = 0;
  const stop = watch(60000);
  report(0.49);
  tick(5000);
  report(0.5);
  tick(800);
  report(0);
  tick(2000);
  report(1);
  tick(700);
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  tick(6000);
  assert.equal(views, 0);
  assert.equal(rotations, 0);
  document.hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  tick(999);
  assert.equal(views, 0);
  tick(1);
  assert.equal(views, 1);
  report(0);
  tick(3000);
  report(1);
  tick(2499);
  assert.equal(views, 1);
  assert.equal(rotations, 0);
  tick(1);
  assert.equal(rotations, 1);
  stop();
  const stopExpiring = watch(500);
  report(1);
  tick(500);
  assert.equal(rotations, 2);
  stopExpiring();
  tick(100000);
  assert.equal(views, 1);
  assert.equal(rotations, 2);
});
