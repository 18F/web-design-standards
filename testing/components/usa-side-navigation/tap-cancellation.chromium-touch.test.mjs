import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-side-navigation/fixture.mjs";
import { layouts, links } from "#components/usa-side-navigation/sidenav.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 and hands `run` link `index`'s label and
 * position, the center point that hits it, and CDP touch input.
 */
async function withTouchPage(variant, index, run) {
  await withDevicePage(variant, async (page) => {
    const point = await centerOf(page.locator(links).nth(index));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: links,
      describe: "text",
    });
    const { label } = layouts[variant][index];
    await run({
      page,
      index,
      label,
      point,
      touches,
      touch: await cdpTouch(page),
    });
  });
}

const clicks = recordsOf("sidenavClicks");

/**
 * Scenario: trusted Chromium touch down on the link, then release inside.
 * Expected: nothing happens on the down event; release activates it once.
 */
async function expectReleaseInsideActivates({
  page,
  index,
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
  await expect.poll(() => clicks(page)).toEqual([index]);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: label,
  });
  await nextFrames(page);
  expect(await clicks(page)).toEqual([index]);
}

/**
 * Scenario: trusted Chromium touch down on the link, move to the page edge,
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
  test("[SN-T02] Touch down does nothing and release inside activates the current link once", async () => {
    await withTouchPage("default", 0, expectReleaseInsideActivates);
  });

  test("[SN-T02] Moving outside before release cancels the current link", async () => {
    await withTouchPage("default", 0, expectMoveOutsideCancels);
  });
});

describe("three-levels variant", () => {
  test("[SN-T02] Touch down does nothing and release inside activates a grandchild link once", async () => {
    await withTouchPage("three-levels", 5, expectReleaseInsideActivates);
  });

  test("[SN-T02] Moving outside before release cancels a grandchild link", async () => {
    await withTouchPage("three-levels", 5, expectMoveOutsideCancels);
  });
});
