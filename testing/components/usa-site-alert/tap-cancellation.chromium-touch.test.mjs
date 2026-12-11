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
import { startFixtureServer } from "#components/usa-site-alert/fixture.mjs";
import { alerts, links } from "#components/usa-site-alert/site-alert.mjs";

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
    await run({
      page,
      index,
      label: alerts[variant].links[index],
      point,
      touches,
      touch: await cdpTouch(page),
    });
  });
}

const clicks = recordsOf("siteAlertClicks");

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
  expect(await clicks(page), "Links activated while touched").toEqual([]);
  await touch("touchEnd");
  await expect.poll(() => clicks(page)).toEqual([index]);
  expect((await touches.events())[1], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: label,
  });
  await nextFrames(page);
  expect(await clicks(page), "Links activated by the release").toEqual([index]);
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
  expect(await touches.events(), "Touch events").toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: label },
    { type: "touchmove", trusted: true, count: 1, target: label, ...outside },
    { type: "touchend", trusted: true, count: 0, target: label },
  ]);
  await nextFrames(page);
  expect(await clicks(page), "Links activated after moving away").toEqual([]);
}

describe("default variant", () => {
  test("[SA-T02] Touch down does nothing and release inside activates the link once", async () => {
    await withTouchPage("default", 0, expectReleaseInsideActivates);
  });

  test("[SA-T02] Moving outside before release cancels the link", async () => {
    await withTouchPage("default", 0, expectMoveOutsideCancels);
  });
});

describe("emergency-list variant", () => {
  test("[SA-T02] Touch down does nothing and release inside activates the second link once", async () => {
    await withTouchPage("emergency-list", 1, expectReleaseInsideActivates);
  });

  test("[SA-T02] Moving outside before release cancels the second link", async () => {
    await withTouchPage("emergency-list", 1, expectMoveOutsideCancels);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: on an emulated phone, the links activate as soon as a touch
   * starts on them.
   * Expected: the release check rejects the activation made while the finger
   * is down.
   */
  test("[SA-T02] A link that activates on touch start fails the release check", async () => {
    await withTouchPage("emergency-list", 1, async (context) => {
      await context.page.evaluate(() =>
        document.addEventListener("touchstart", (event) =>
          event.target.closest(".usa-site-alert a")?.click(),
        ),
      );
      await expect(expectReleaseInsideActivates(context)).rejects.toThrow(
        "Links activated while touched",
      );
    });
  });

  /**
   * Scenario: on an emulated phone, the links activate when a touch ends
   * anywhere after starting on them.
   * Expected: the cancellation check rejects the activation after the finger
   * moves away.
   */
  test("[SA-T02] A link that activates on any touch end fails the cancellation check", async () => {
    await withTouchPage("emergency-list", 1, async (context) => {
      await context.page.evaluate(() =>
        document.addEventListener("touchend", (event) =>
          event.target.closest(".usa-site-alert a")?.click(),
        ),
      );
      await expect(expectMoveOutsideCancels(context)).rejects.toThrow(
        "Links activated after moving away",
      );
    });
  });
});
