import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-tooltip/fixture.mjs";
import {
  clicks,
  perceivedLabel,
  shipped,
  triggerAt,
} from "#components/usa-tooltip/tooltips.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 and hands `run` the first trigger's label,
 * the center point that hits it, and CDP touch input.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const point = await centerOf(triggerAt(page, 0));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: ".usa-tooltip__trigger",
      describe: perceivedLabel,
    });
    const label = shipped[variant][0].name;
    await run({ page, label, point, touches, touch: await cdpTouch(page) });
  });
}

/**
 * Scenario: trusted Chromium touch down on the first trigger, then release
 * inside.
 * Expected: nothing is clicked on the down event; release clicks it once.
 */
async function expectReleaseInsideActivates({
  page,
  label,
  point,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      { type: "touchstart", trusted: true, count: 1, target: label, ...point },
    ]);
  await nextFrames(page);
  expect(await clicks(page), "Clicks after touch down").toEqual([]);
  await touch("touchEnd");
  await expect
    .poll(() => clicks(page), { message: "Clicks after release" })
    .toEqual([label]);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: label,
  });
  await nextFrames(page);
  expect(await clicks(page), "Clicks after the page settles").toEqual([label]);
}

/**
 * Scenario: trusted Chromium touch down on the first trigger, move to the
 * page edge, then release there.
 * Expected: nothing is clicked.
 */
async function expectMoveOutsideCancels({
  page,
  label,
  point,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  const outside = await pointOutside(page, point, "button, a, .usa-tooltip");
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: label },
    { type: "touchmove", trusted: true, count: 1, target: label, ...outside },
    { type: "touchend", trusted: true, count: 0, target: label },
  ]);
  await nextFrames(page);
  expect(await clicks(page), "Clicks after release outside").toEqual([]);
}

describe("default variant", () => {
  test("[TT-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("default", expectReleaseInsideActivates);
  });

  test("[TT-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("default", expectMoveOutsideCancels);
  });
});

describe("utility variant", () => {
  test("[TT-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("utility", expectReleaseInsideActivates);
  });

  test("[TT-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("utility", expectMoveOutsideCancels);
  });
});

describe("test pattern", () => {
  test("[TT-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("test", expectReleaseInsideActivates);
  });

  test("[TT-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("test", expectMoveOutsideCancels);
  });
});
