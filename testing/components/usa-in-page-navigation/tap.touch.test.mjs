import { describe, expect, test } from "vitest";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-in-page-navigation/fixture.mjs";
import { settleScroll } from "#support/isolation.mjs";
import {
  aside,
  navLinks,
  sectionFor,
} from "#components/usa-in-page-navigation/navigation.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior. In
 * portrait both phones are narrower than the tablet breakpoint, where USWDS
 * hides the navigation, so each test turns the phone to landscape.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: turn the phone to landscape and tap link `index` with one
 * finger, then wait for the scroll to end.
 * Expected: the one trusted touch lands on that link, the URL hash names its
 * section, and the section heading lies inside the viewport with nothing
 * covering it.
 */
async function expectTapJumps(page, index) {
  await rotateToLandscape(page);
  expect(
    await isOrientation(page, "landscape"),
    "The phone must be in landscape",
  ).toBe(true);
  expect(
    await aside(page).isVisible(),
    "The navigation must be shown in landscape",
  ).toBe(true);
  const link = navLinks(page).nth(index);
  const href = await link.getAttribute("href");
  const touches = await recordTouches(page, {
    within: ".usa-in-page-nav__link",
    describe: "href",
  });
  await link.tap();
  await settleScroll(page);
  expect(await touches.events(), "Touch starts").toMatchObject([
    { type: "touchstart", count: 1, trusted: true, target: href },
  ]);
  expect(new URL(page.url()).hash).toBe(href);
  await expectInViewAndUncovered(await sectionFor(link));
}

describe("default variant", () => {
  test("[IP-T01] A single-finger tap on a link jumps to its section in landscape", async () => {
    await withDevicePage("default", (page) => expectTapJumps(page, 3));
  });
});

describe("nested headers variant", () => {
  test("[IP-T01] A single-finger tap on a link jumps to its section in landscape", async () => {
    await withDevicePage("nested-headers", (page) => expectTapJumps(page, 3));
  });
});
