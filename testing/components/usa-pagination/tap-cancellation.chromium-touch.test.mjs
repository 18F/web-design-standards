import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-pagination/fixture.mjs";
import {
  clicks,
  controlAt,
  controls,
  layouts,
} from "#components/usa-pagination/pagination.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 and hands `run` the label of the control at
 * `position` in the first navigation, the center point that hits it, and
 * CDP touch input.
 */
async function withTouchPage(variant, position, run) {
  await withDevicePage(variant, async (page) => {
    const point = await centerOf(controlAt(page, { nav: 0, position }));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: controls,
      describe: (element) => element.getAttribute("aria-label").trim(),
    });
    const { label } = layouts[variant][0].items.find(
      (item) => item.position === position,
    );
    await run({ page, label, point, touches, touch: await cdpTouch(page) });
  });
}

/**
 * Scenario: trusted Chromium touch down on the page, then release inside.
 * Expected: nothing happens on the down event; release activates it once.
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
  expect(await clicks(page)).toEqual([]);
  await touch("touchEnd");
  await expect.poll(() => clicks(page)).toEqual([label]);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: label,
  });
  await nextFrames(page);
  expect(await clicks(page)).toEqual([label]);
}

/**
 * Scenario: trusted Chromium touch down on the page, move to the page edge,
 * then release there.
 * Expected: nothing is activated.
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
  const outside = await pointOutside(page, point, "a, button");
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
  expect(await clicks(page)).toEqual([]);
}

describe("default variant", () => {
  test("[PG-T02] Touch down does nothing and release inside activates the current page once", async () => {
    await withTouchPage("default", 3, expectReleaseInsideActivates);
  });

  test("[PG-T02] Moving outside before release cancels the current page", async () => {
    await withTouchPage("default", 3, expectMoveOutsideCancels);
  });
});

describe("buttons variant", () => {
  test("[PG-T02] Touch down does nothing and release inside activates a page button once", async () => {
    await withTouchPage("buttons", 4, expectReleaseInsideActivates);
  });

  test("[PG-T02] Moving outside before release cancels a page button", async () => {
    await withTouchPage("buttons", 4, expectMoveOutsideCancels);
  });
});
