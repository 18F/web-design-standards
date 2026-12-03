import { describe, expect, test } from "vitest";
import { fontsSettled } from "#support/isolation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-language-selector/fixture.mjs";
import {
  countLinkClicks,
  expectListOpen,
  linkNames,
  linksFor,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior. Both
 * devices are narrower than the 1024px header breakpoint, so the in-header
 * example shows its mobile copy.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/** The index of the link each test taps: Español. */
const chosen = linkNames.findIndex((name) => name.startsWith("Español"));

/**
 * Scenario: trusted single-finger taps on the closed button, then on the
 * Español link in the open list.
 * Expected: the first tap opens the list; the second reaches the Español
 * link as one trusted click and no other link.
 */
async function expectTapsOpenAndChoose(page) {
  const button = toggle(page);
  await expectListOpen(button, false);
  const touches = await recordTouches(page, {
    within: "button, a",
    describe: "text",
  });
  await button.tap();
  await expectListOpen(button, true);
  await fontsSettled(page);
  const links = await linksFor(button);
  await countLinkClicks(links);
  await links.nth(chosen).tap();
  await expect
    .poll(() => page.evaluate(() => window.linkClickEvents))
    .toEqual([{ index: chosen, trusted: true }]);
  expect(
    (await touches.events()).map(({ type, count, trusted, target }) => ({
      type,
      count,
      trusted,
      target: target?.replace(/\s+/g, " "),
    })),
    "Touch starts",
  ).toEqual([
    { type: "touchstart", count: 1, trusted: true, target: "Languages" },
    {
      type: "touchstart",
      count: 1,
      trusted: true,
      target: linkNames[chosen],
    },
  ]);
}

/**
 * A realistic page length, so the page content reaches below the open list;
 * the fixture page ends after one short paragraph.
 */
const longPage = "main { min-height: 150vh; }";

/**
 * Scenario: open the list with a trusted tap on the button, then tap the page
 * content near the bottom left corner of the viewport, outside the selector.
 * Expected: the outside tap closes the list and activates no link.
 */
async function expectOutsideTapCloses(page) {
  await page.addStyleTag({ content: longPage });
  const button = toggle(page);
  await button.tap();
  await expectListOpen(button, true);
  await countLinkClicks(await linksFor(button));
  const outside = await page.evaluate(() => {
    const point = { x: 8, y: window.innerHeight - 8 };
    const hit = document.elementFromPoint(point.x, point.y);
    return {
      ...point,
      inPage: document.querySelector("main").contains(hit),
      inSelector: hit.closest(".usa-language-container") !== null,
    };
  });
  expect(outside, "The outside point").toMatchObject({
    inPage: true,
    inSelector: false,
  });
  await page.touchscreen.tap(outside.x, outside.y);
  await expectListOpen(button, false);
  expect(
    await page.evaluate(() => window.linkClicks),
    "Link clicks after the outside tap",
  ).toEqual(linkNames.map(() => 0));
}

describe("three-or-more variant", () => {
  test("[LN-T01] A tap opens the list and a tap on a link activates it", async () => {
    await withDevicePage("three-or-more", expectTapsOpenAndChoose);
  });

  test("[LN-T02] A tap outside the open list closes it", async () => {
    await withDevicePage("three-or-more", expectOutsideTapCloses);
  });
});

describe("unstyled variant", () => {
  test("[LN-T01] A tap opens the list and a tap on a link activates it", async () => {
    await withDevicePage("unstyled", expectTapsOpenAndChoose);
  });

  test("[LN-T02] A tap outside the open list closes it", async () => {
    await withDevicePage("unstyled", expectOutsideTapCloses);
  });
});

describe("in-header variant", () => {
  test("[LN-T01] A tap opens the list and a tap on a link activates it", async () => {
    await withDevicePage("in-header", expectTapsOpenAndChoose);
  });

  test("[LN-T02] A tap outside the open list closes it", async () => {
    await withDevicePage("in-header", expectOutsideTapCloses);
  });
});
