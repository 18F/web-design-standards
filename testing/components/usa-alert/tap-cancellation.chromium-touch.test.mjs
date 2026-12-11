import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-alert/fixture.mjs";
import {
  alertLinks,
  clicks,
  storyLink,
} from "#components/usa-alert/alerts.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 * At its 412px width every alert's link wraps onto two lines, so the touch
 * lands on the center of the link's first line.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 and hands `run` the center of the first line
 * of the alert's link and CDP touch input, recording every touch event with
 * the link's text.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const point = await centerOf(page.locator(alertLinks), { line: 0 });
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: alertLinks,
      describe: "text",
    });
    await run({ page, point, touches, touch: await cdpTouch(page) });
  });
}

/**
 * Scenario: trusted Chromium touch down on the alert's link, then release
 * inside.
 * Expected: nothing happens on the down event; release activates it once.
 */
async function expectReleaseInsideActivates({ page, point, touches, touch }) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      {
        type: "touchstart",
        trusted: true,
        count: 1,
        target: storyLink,
        ...point,
      },
    ]);
  await nextFrames(page);
  expect(await clicks(page), "Links activated while touched").toEqual([]);
  await touch("touchEnd");
  await expect.poll(() => clicks(page)).toEqual([storyLink]);
  expect((await touches.events())[1], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: storyLink,
  });
  await nextFrames(page);
  expect(await clicks(page), "Links activated by the release").toEqual([
    storyLink,
  ]);
}

/**
 * Scenario: trusted Chromium touch down on the alert's link, move to the
 * page edge, then release there.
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
  expect(await touches.events(), "Touch phases").toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: storyLink },
    {
      type: "touchmove",
      trusted: true,
      count: 1,
      target: storyLink,
      ...outside,
    },
    { type: "touchend", trusted: true, count: 0, target: storyLink },
  ]);
  await nextFrames(page);
  expect(await clicks(page), "Links activated after moving off").toEqual([]);
}

describe("error variant", () => {
  test("[AL-T02] Touch down does nothing and release inside activates the alert's link once", async () => {
    await withTouchPage("error", expectReleaseInsideActivates);
  });

  test("[AL-T02] Moving outside before release cancels the alert's link", async () => {
    await withTouchPage("error", expectMoveOutsideCancels);
  });
});

describe("test variant", () => {
  test("[AL-T02] Touch down does nothing and release inside activates the alert's link once", async () => {
    await withTouchPage("test", expectReleaseInsideActivates);
  });

  test("[AL-T02] Moving outside before release cancels the alert's link", async () => {
    await withTouchPage("test", expectMoveOutsideCancels);
  });
});

/**
 * Scenario: on an emulated phone, the alert's link records an activation as
 * soon as a touch starts on it.
 */
async function activateOnTouchStart(page) {
  await page
    .locator(alertLinks)
    .evaluate((link) =>
      link.addEventListener("touchstart", () =>
        window.alertClicks.push(link.textContent.trim()),
      ),
    );
}

describe("negative controls", () => {
  /**
   * Scenario: the alert's link activates on touch start, then the finger
   * releases on it.
   * Expected: the release check rejects the activation made while the finger
   * is down.
   */
  test(
    "[AL-T02] A link that activates on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withTouchPage("error", async (context) => {
        await activateOnTouchStart(context.page);
        await expect(expectReleaseInsideActivates(context)).rejects.toThrow(
          /Links activated while touched/,
        );
      });
    },
  );

  /**
   * Scenario: the alert's link activates on touch start, then the finger
   * moves to the page edge and releases there.
   * Expected: the cancellation check rejects the activation the cancelled
   * touch made.
   */
  test(
    "[AL-T02] A link that activates on touch start fails the cancellation check",
    { tags: ["control"] },
    async () => {
      await withTouchPage("error", async (context) => {
        await activateOnTouchStart(context.page);
        await expect(expectMoveOutsideCancels(context)).rejects.toThrow(
          /Links activated after moving off/,
        );
      });
    },
  );
});
