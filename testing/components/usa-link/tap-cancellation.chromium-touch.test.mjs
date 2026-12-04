import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-link/fixture.mjs";
import {
  layouts,
  linkClicks,
  links,
  routeExternalLinks,
} from "#components/usa-link/links.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 with the external site answered offline and
 * hands `run` link `index`'s label and position, the center point that hits
 * it, and CDP touch input.
 */
async function withTouchPage(variant, index, run) {
  await withDevicePage(variant, async (page) => {
    await routeExternalLinks(page);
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
  expect(await linkClicks(page)).toEqual([]);
  await touch("touchEnd");
  await expect.poll(() => linkClicks(page)).toEqual([index]);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: label,
  });
  await nextFrames(page);
  expect(await linkClicks(page)).toEqual([index]);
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
  expect(await linkClicks(page)).toEqual([]);
}

describe("default variant", () => {
  test("[LK-T02] Touch down does nothing and release inside activates a text link once", async () => {
    await withTouchPage("default", 0, expectReleaseInsideActivates);
  });

  test("[LK-T02] Moving outside before release cancels a text link", async () => {
    await withTouchPage("default", 0, expectMoveOutsideCancels);
  });

  test("[LK-T02] Touch down does nothing and release inside activates an external link once", async () => {
    await withTouchPage("default", 2, expectReleaseInsideActivates);
  });

  test("[LK-T02] Moving outside before release cancels an external link", async () => {
    await withTouchPage("default", 2, expectMoveOutsideCancels);
  });
});
