import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-accordion/fixture.mjs";
import {
  buttonAt,
  expectOpenPanels,
} from "#components/usa-accordion/assertions.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens `variant` on an emulated Pixel 7, records every touch event with the
 * panel its button controls and hands `run` the center of the second button.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const button = buttonAt(page, 1);
    const point = await centerOf(button);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: ".usa-accordion__button",
      describe: "aria-controls",
    });
    const panel = await button.getAttribute("aria-controls");
    await run({ page, point, panel, touches, touch: await cdpTouch(page) });
  });
}

/**
 * Scenario: trusted Chromium touch down on the second button, then release
 * on it.
 * Expected: the press changes nothing; the release opens the second panel.
 */
async function expectReleaseInsideToggles({
  page,
  point,
  panel,
  touches,
  touch,
}) {
  await expectOpenPanels(page, [0]);
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      {
        type: "touchstart",
        trusted: true,
        count: 1,
        target: panel,
        ...point,
      },
    ]);
  await nextFrames(page);
  await expectOpenPanels(page, [0]);
  await touch("touchEnd");
  await expect
    .poll(() => buttonAt(page, 1).getAttribute("aria-expanded"))
    .toBe("true");
  await expectOpenPanels(page, [1]);
  expect((await touches.events())[1], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: panel,
  });
}

/**
 * Scenario: trusted Chromium touch down on the second button, move outside
 * the accordion, then release.
 * Expected: the cancelled touch leaves every panel as it was.
 */
async function expectMoveOutsideCancels({ page, point, touches, touch }) {
  await expectOpenPanels(page, [0]);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  await expectOpenPanels(page, [0]);
  const outside = await pointOutside(page, point, ".usa-accordion");
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  expect((await touches.events())[1], "Touch move").toMatchObject({
    type: "touchmove",
    trusted: true,
    count: 1,
    ...outside,
  });
  await expectOpenPanels(page, [0]);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect((await touches.events())[2], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
  });
  await nextFrames(page);
  await expectOpenPanels(page, [0]);
}

describe("default variant", () => {
  test("[AC-T02] A touch press toggles nothing until release on the button", async () => {
    await withTouchPage("default", expectReleaseInsideToggles);
  });

  test("[AC-T02] Moving outside before release cancels the toggle", async () => {
    await withTouchPage("default", expectMoveOutsideCancels);
  });
});
