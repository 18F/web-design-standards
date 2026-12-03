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
import { startFixtureServer } from "#components/usa-card/fixture.mjs";
import { linkLabel, links } from "#components/usa-card/cards.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 and hands `run` the position of the card
 * whose link is touched, the center point that hits the link, and CDP touch
 * input.
 */
async function withTouchPage(variant, index, run) {
  await withDevicePage(variant, async (page) => {
    const point = await centerOf(page.locator(links).nth(index));
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: links,
      describe: "text",
    });
    await run({ page, index, point, touches, touch: await cdpTouch(page) });
  });
}

const clicks = recordsOf("cardClicks");

/**
 * Scenario: trusted Chromium touch down on the card link, then release
 * inside.
 * Expected: nothing happens on the down event; release activates it once.
 */
async function expectReleaseInsideActivates({
  page,
  index,
  point,
  touches,
  touch,
}) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      {
        type: "touchstart",
        trusted: true,
        count: 1,
        target: linkLabel,
        ...point,
      },
    ]);
  await nextFrames(page);
  expect(await clicks(page), "Card links activated on touch down").toEqual([]);
  await touch("touchEnd");
  await expect.poll(() => clicks(page)).toEqual([index]);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: linkLabel,
  });
  await nextFrames(page);
  expect(await clicks(page), "Card links activated after release").toEqual([
    index,
  ]);
}

/**
 * Scenario: trusted Chromium touch down on the card link, move to the page
 * edge, then release there.
 * Expected: nothing is activated.
 */
async function expectMoveOutsideCancels({ page, point, touches, touch }) {
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  const outside = await pointOutside(page, point, "a, button");
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: linkLabel },
    {
      type: "touchmove",
      trusted: true,
      count: 1,
      target: linkLabel,
      ...outside,
    },
    { type: "touchend", trusted: true, count: 0, target: linkLabel },
  ]);
  await nextFrames(page);
  expect(await clicks(page), "Card links activated").toEqual([]);
}

describe("default variant", () => {
  test("[CD-T02] Touch down does nothing and release inside activates the first card link once", async () => {
    await withTouchPage("default", 0, expectReleaseInsideActivates);
  });

  test("[CD-T02] Moving outside before release cancels the first card link", async () => {
    await withTouchPage("default", 0, expectMoveOutsideCancels);
  });
});

describe("flag variant", () => {
  test("[CD-T02] Touch down does nothing and release inside activates a flag card link once", async () => {
    await withTouchPage("flag", 1, expectReleaseInsideActivates);
  });

  test("[CD-T02] Moving outside before release cancels a flag card link", async () => {
    await withTouchPage("flag", 1, expectMoveOutsideCancels);
  });
});
