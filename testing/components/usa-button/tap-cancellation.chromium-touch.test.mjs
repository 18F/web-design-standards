import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-button/fixture.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens the variant on Pixel 7 and hands `run` the first enabled button's
 * label, the center point that hits it, and CDP touch input.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const button = page
      .locator('.usa-button:not(:disabled):not([aria-disabled="true"])')
      .first();
    const point = await centerOf(button);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: ".usa-button",
      describe: "text",
    });
    const label = (await button.textContent()).trim();
    await run({ page, label, point, touches, touch: await cdpTouch(page) });
  });
}

const activations = (page) =>
  page.evaluate(() => ({
    clicks: window.buttonClicks,
    submissions: window.buttonSubmissions,
    // Following href="#" leaves location.hash empty, so check the URL.
    followedLink: window.location.href.endsWith("#"),
  }));
const nothingActivated = { clicks: [], submissions: [], followedLink: false };

/**
 * What one activation of the button records: a click, plus a submission in
 * the form example or a followed "#" link in the links example.
 */
async function expectedActivation(page, label) {
  const { isForm, isLink } = await page.evaluate(() => ({
    isForm: Boolean(document.querySelector("#button-form")),
    isLink: Boolean(document.querySelector("a.usa-button")),
  }));
  return {
    clicks: [label],
    submissions: isForm ? [label] : [],
    followedLink: isLink,
  };
}

/**
 * Scenario: trusted Chromium touch down on the button, then release inside.
 * Expected: nothing happens on the down event; release activates once.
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
  expect(await activations(page)).toEqual(nothingActivated);
  await touch("touchEnd");
  const expected = await expectedActivation(page, label);
  await expect.poll(() => activations(page)).toEqual(expected);
  expect((await touches.events())[1]).toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: label,
  });
  await nextFrames(page);
  expect(await activations(page)).toEqual(expected);
}

/**
 * Scenario: trusted Chromium touch down on the button, move to the page
 * edge, then release there.
 * Expected: nothing is clicked, submitted or followed.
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
  expect(await activations(page)).toEqual(nothingActivated);
}

describe("default variant", () => {
  test("[BT-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("default", expectReleaseInsideActivates);
  });

  test("[BT-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("default", expectMoveOutsideCancels);
  });
});

describe("unstyled variant", () => {
  test("[BT-T02] Touch down does nothing and release inside activates once", async () => {
    await withTouchPage("unstyled", expectReleaseInsideActivates);
  });

  test("[BT-T02] Moving outside before release cancels the press", async () => {
    await withTouchPage("unstyled", expectMoveOutsideCancels);
  });
});

describe("links variant", () => {
  test("[BT-T02] Touch down does nothing and release inside follows the link once", async () => {
    await withTouchPage("links", expectReleaseInsideActivates);
  });

  test("[BT-T02] Moving outside before release cancels the link", async () => {
    await withTouchPage("links", expectMoveOutsideCancels);
  });
});

describe("consumer form example", () => {
  test("[BT-T02] Touch down does nothing and release inside submits once", async () => {
    await withTouchPage("form", expectReleaseInsideActivates);
  });

  test("[BT-T02] Moving outside before release cancels the submission", async () => {
    await withTouchPage("form", expectMoveOutsideCancels);
  });
});
