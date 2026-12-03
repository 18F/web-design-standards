import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-button-group/fixture.mjs";
import { enabledSelector } from "#components/usa-button/assertions.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 and hands `run` the first enabled control
 * matching `selector`: its label, whether it is a link, the center point that
 * hits it, and CDP touch input.
 */
async function withTouchPage(variant, selector, run) {
  await withDevicePage(variant, async (page) => {
    const control = page.locator(selector).first();
    const point = await centerOf(control);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: ".usa-button",
      describe: "text",
    });
    const label = (await control.textContent()).trim();
    const isLink = await control.evaluate((element) => element.matches("a"));
    await run({
      page,
      control,
      label,
      isLink,
      point,
      touches,
      touch: await cdpTouch(page),
    });
  });
}

const activations = (page) =>
  page.evaluate(() => ({
    clicks: window.buttonClicks,
    // Following href="#" leaves location.hash empty, so check the URL.
    followedLink: window.location.href.endsWith("#"),
  }));
const nothingActivated = { clicks: [], followedLink: false };

/**
 * Scenario: trusted Chromium touch down on the control, then release inside.
 * Expected: nothing happens on the down event; release activates once, and
 * follows a link once.
 */
async function expectReleaseInsideActivates({
  page,
  label,
  isLink,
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
  expect(
    await activations(page),
    `Activations while ${label} is touched`,
  ).toEqual(nothingActivated);
  await touch("touchEnd");
  const expected = { clicks: [label], followedLink: isLink };
  await expect.poll(() => activations(page)).toEqual(expected);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: label,
  });
  await nextFrames(page);
  expect(
    await activations(page),
    `Activations after releasing ${label}`,
  ).toEqual(expected);
}

/**
 * Scenario: trusted Chromium touch down on the control, move to the page
 * edge, then release there.
 * Expected: nothing is clicked or followed.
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
  const outside = await pointOutside(page, point, "button, a");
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
  expect(
    await activations(page),
    `Activations after moving off ${label}`,
  ).toEqual(nothingActivated);
}

const firstButton = `button${enabledSelector}`;
const firstLink = `a${enabledSelector}`;

describe("default variant", () => {
  test("[BG-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("default", firstButton, expectReleaseInsideActivates);
  });

  test("[BG-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("default", firstButton, expectMoveOutsideCancels);
  });

  test("[BG-T02] Touch down does nothing and release inside follows the link once", async () => {
    await withTouchPage("default", firstLink, expectReleaseInsideActivates);
  });

  test("[BG-T02] Moving outside before release cancels the link", async () => {
    await withTouchPage("default", firstLink, expectMoveOutsideCancels);
  });
});

describe("segmented variant", () => {
  test("[BG-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("segmented", firstButton, expectReleaseInsideActivates);
  });

  test("[BG-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("segmented", firstButton, expectMoveOutsideCancels);
  });
});

describe("text-wrapping variant", () => {
  test("[BG-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage(
      "text-wrapping",
      firstButton,
      expectReleaseInsideActivates,
    );
  });

  test("[BG-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("text-wrapping", firstButton, expectMoveOutsideCancels);
  });

  test("[BG-T02] Touch down does nothing and release inside follows the link once", async () => {
    await withTouchPage(
      "text-wrapping",
      firstLink,
      expectReleaseInsideActivates,
    );
  });

  test("[BG-T02] Moving outside before release cancels the link", async () => {
    await withTouchPage("text-wrapping", firstLink, expectMoveOutsideCancels);
  });
});

describe("nested variant", () => {
  test("[BG-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("nested", firstButton, expectReleaseInsideActivates);
  });

  test("[BG-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("nested", firstButton, expectMoveOutsideCancels);
  });

  test("[BG-T02] Touch down does nothing and release inside follows the link once", async () => {
    await withTouchPage("nested", firstLink, expectReleaseInsideActivates);
  });

  test("[BG-T02] Moving outside before release cancels the link", async () => {
    await withTouchPage("nested", firstLink, expectMoveOutsideCancels);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the Continue button clicks itself as soon
   * as a touch starts on it.
   * Expected: the release check rejects the click made while the finger is
   * down.
   */
  test(
    "[BG-T02] A button that clicks on touch start fails the release check",
    { tags: ["control"] },
    async () => {
      await withTouchPage("default", firstButton, async (state) => {
        await state.control.evaluate((button) =>
          button.addEventListener("touchstart", () => button.click()),
        );
        await expect(expectReleaseInsideActivates(state)).rejects.toThrow(
          /Activations while Continue is touched/,
        );
      });
    },
  );

  /**
   * Scenario: on an emulated phone, the Continue button clicks itself when a
   * touch that started on it ends anywhere.
   * Expected: the cancellation check rejects the click after the finger
   * moved off.
   */
  test(
    "[BG-T02] A button that clicks on any touch end fails the cancellation check",
    { tags: ["control"] },
    async () => {
      await withTouchPage("default", firstButton, async (state) => {
        await state.control.evaluate((button) =>
          button.addEventListener("touchend", () => button.click()),
        );
        await expect(expectMoveOutsideCancels(state)).rejects.toThrow(
          /Activations after moving off Continue/,
        );
      });
    },
  );
});
