import { describe, expect, test } from "vitest";
import {
  cdpTouch,
  centerOf,
  pointOutside,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-in-page-navigation/fixture.mjs";
import { settleScroll } from "#support/isolation.mjs";
import { navLinks } from "#components/usa-in-page-navigation/navigation.mjs";

/**
 * Playwright's touchscreen exposes tap only. Chromium CDP supplies separate
 * trusted touch phases. Pixel 7 emulation is not physical-device evidence.
 * In portrait the phone is narrower than the tablet breakpoint, where USWDS
 * hides the navigation, so each test turns it to landscape.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Opens `variant` on an emulated Pixel 7 in landscape, records every touch
 * event with the link it lands on and hands `run` the center of the fourth
 * link.
 */
async function withTouchPage(variant, run) {
  await withDevicePage(variant, async (page) => {
    await rotateToLandscape(page);
    const link = navLinks(page).nth(3);
    const point = await centerOf(link, { scroll: false });
    const touches = await recordTouches(page, {
      types: ["touchstart", "touchmove", "touchend"],
      within: ".usa-in-page-nav__link",
      describe: "href",
    });
    await run({
      page,
      point,
      href: await link.getAttribute("href"),
      touches,
      touch: await cdpTouch(page),
    });
  });
}

// The scroll position and URL, which a jump changes.
const pageState = (page) =>
  page.evaluate(() => ({ scroll: window.scrollY, url: window.location.href }));

/**
 * Scenario: trusted Chromium touch down on the fourth link, then release on
 * it.
 * Expected: the press scrolls nothing and keeps the URL; the release jumps,
 * setting the hash to the link's section.
 */
async function expectReleaseInsideJumps({ page, point, href, touches, touch }) {
  const start = await pageState(page);
  await touch("touchStart", point);
  await expect
    .poll(() => touches.events())
    .toEqual([
      { type: "touchstart", trusted: true, count: 1, target: href, ...point },
    ]);
  await settleScroll(page);
  expect(await pageState(page), "Page state while pressed").toEqual(start);
  await touch("touchEnd");
  await expect.poll(() => new URL(page.url()).hash).toBe(href);
  await settleScroll(page);
  expect(
    await page.evaluate(() => window.scrollY),
    "Scroll position after the jump",
  ).toBeGreaterThan(start.scroll);
  expect((await touches.events())[1], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
    target: href,
  });
}

/**
 * Scenario: trusted Chromium touch down on the fourth link, move outside the
 * navigation, then release.
 * Expected: the cancelled touch scrolls nothing and keeps the URL.
 */
async function expectMoveOutsideCancels({ page, point, touches, touch }) {
  const start = await pageState(page);
  await touch("touchStart", point);
  await expect.poll(() => touches.count()).toBe(1);
  const outside = await pointOutside(page, point, ".usa-in-page-nav");
  await touch("touchMove", outside);
  await expect.poll(() => touches.count()).toBe(2);
  expect((await touches.events())[1], "Touch move").toMatchObject({
    type: "touchmove",
    trusted: true,
    count: 1,
    ...outside,
  });
  await touch("touchEnd");
  await expect.poll(() => touches.count()).toBe(3);
  expect((await touches.events())[2], "Touch end").toMatchObject({
    type: "touchend",
    trusted: true,
    count: 0,
  });
  await settleScroll(page);
  expect(await pageState(page), "Page state after the cancelled touch").toEqual(
    start,
  );
}

describe("default variant", () => {
  test("[IP-T02] A touch press jumps nowhere until release on the link", async () => {
    await withTouchPage("default", expectReleaseInsideJumps);
  });

  test("[IP-T02] Moving outside before release cancels the jump", async () => {
    await withTouchPage("default", expectMoveOutsideCancels);
  });
});
