import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import {
  cdpTouch,
  centerOf,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-banner/fixture.mjs";
import {
  copy,
  example,
  expectGuidanceOpen,
  toggle,
} from "#components/usa-banner/assertions.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation, 412px wide, shows the banner's
 * full-width mobile button; it is not physical-device evidence.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens `variant` on an emulated Pixel 7, records every touch event with the
 * text of the button it touched and hands `run` the center of the closed
 * button.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    const button = toggle(page);
    await expectGuidanceOpen(button, false);
    const point = await centerOf(button);
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: "button",
      describe: "text",
    });
    await run({
      page,
      button,
      point,
      touches,
      touch: await cdpTouch(page),
      action: copy[variant].action,
    });
  });
}

/**
 * The page point 24px below the banner, level with `point`: where a touch
 * moves to leave the button. The full-width button spans the viewport, so
 * the shared point at the viewport's left edge still lands on it. The
 * banner is found through a web component's shadow root, and the point must
 * hit the page outside the element that holds the banner.
 */
async function pointBelowBanner(page, point) {
  const banner = await example(page).locator(".usa-banner").boundingBox();
  const below = { x: point.x, y: Math.round(banner.y + banner.height + 24) };
  const offBanner = await page.evaluate(({ x, y }) => {
    const hit = document.elementFromPoint(x, y);
    return hit !== null && !hit.closest("#banner-example");
  }, below);
  expect(offBanner, "The point below must be off the banner").toBe(true);
  return below;
}

/**
 * Scenario: trusted Chromium touch down on the closed button, then release
 * on it.
 * Expected: the press leaves the guidance closed; the release opens it.
 */
async function expectReleaseOpens({
  page,
  button,
  point,
  touches,
  touch,
  action,
}) {
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      { type: "touchstart", trusted: true, count: 1, target: action, ...point },
    ]);
  await nextFrames(page);
  await expectGuidanceOpen(button, false);
  await touch("touchEnd");
  await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
  await expectGuidanceOpen(button, true);
  expect((await touches.events())[1], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: action,
  });
}

/**
 * Scenario: trusted Chromium touch down on the closed button, move below the
 * banner, then release; then press and release on the button.
 * Expected: the cancelled touch leaves the guidance closed; the full press
 * and release opens it, so the button was operable all along.
 */
async function expectMoveOffCancels({
  page,
  button,
  point,
  touches,
  touch,
  action,
}) {
  const outside = await pointBelowBanner(page, point);
  await touch("touchStart", point);
  await touch("touchMove", outside);
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect(await touches.events()).toMatchObject([
    { type: "touchstart", trusted: true, count: 1, target: action },
    { type: "touchmove", trusted: true, count: 1, ...outside },
    { type: "touchend", trusted: true, count: 0 },
  ]);
  await nextFrames(page);
  await expectGuidanceOpen(button, false);
  await touch("touchStart", point);
  await touch("touchEnd");
  await expect.poll(() => button.getAttribute("aria-expanded")).toBe("true");
}

describe("default variant", () => {
  test("[BN-T02] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("default", expectReleaseOpens);
  });

  test("[BN-T02] Moving off the button before release cancels it", async () => {
    await withTouchPage("default", expectMoveOffCancels);
  });
});

describe("default-spanish variant", () => {
  test("[BN-T02] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("default-spanish", expectReleaseOpens);
  });

  test("[BN-T02] Moving off the button before release cancels it", async () => {
    await withTouchPage("default-spanish", expectMoveOffCancels);
  });
});

describe("mil variant", () => {
  test("[BN-T02] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("mil", expectReleaseOpens);
  });

  test("[BN-T02] Moving off the button before release cancels it", async () => {
    await withTouchPage("mil", expectMoveOffCancels);
  });
});

describe("mil-spanish variant", () => {
  test("[BN-T02] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("mil-spanish", expectReleaseOpens);
  });

  test("[BN-T02] Moving off the button before release cancels it", async () => {
    await withTouchPage("mil-spanish", expectMoveOffCancels);
  });
});

describe("consumer web component example", () => {
  test("[BN-T02] A touch press opens nothing until release on the button", async () => {
    await withTouchPage("web-component", expectReleaseOpens);
  });

  test("[BN-T02] Moving off the button before release cancels it", async () => {
    await withTouchPage("web-component", expectMoveOffCancels);
  });
});
