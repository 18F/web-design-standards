import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-side-navigation/fixture.mjs";
import { expectLinksFit } from "#components/usa-side-navigation/fit.mjs";
import { layouts, links } from "#components/usa-side-navigation/sidenav.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });
const clicks = recordsOf("sidenavClicks");

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each link in turn, nested links included.
 * Expected: the links fit the narrow viewport, and each tap lands on the
 * tapped link and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page, variant) {
  const layout = layouts[variant];
  await expectLinksFit(page, layout.length);
  const touches = await recordTouches(page, {
    within: links,
    describe: "text",
  });
  for (const link of await page.locator(links).all()) await link.tap();
  expect(await touches.events()).toMatchObject(
    layout.map(({ label }) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await clicks(page)).toEqual(layout.map((_, index) => index));
}

describe("default variant", () => {
  test("[SN-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("two-levels variant", () => {
  test("[SN-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("two-levels", (page) =>
      expectEachTapActivatesOnce(page, "two-levels"),
    );
  });
});

describe("three-levels variant", () => {
  test("[SN-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("three-levels", (page) =>
      expectEachTapActivatesOnce(page, "three-levels"),
    );
  });
});
