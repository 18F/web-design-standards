import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-link/fixture.mjs";
import {
  layouts,
  linkClicks,
  links,
  routeExternalLinks,
} from "#components/usa-link/links.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: at the emulated device width, with the external site answered
 * offline, a trusted single-finger tap on each link in turn.
 * Expected: each tap lands on the tapped link and activates it exactly once,
 * and the page stays where it is.
 */
async function expectEachTapActivatesOnce(page, variant) {
  const layout = layouts[variant];
  await routeExternalLinks(page);
  const address = page.url();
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
  expect(await linkClicks(page)).toEqual(layout.map((_, index) => index));
  expect(page.url(), "The page address after the taps").toBe(address);
}

describe("default variant", () => {
  test("[LK-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("consumer long-labels example", () => {
  test("[LK-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("long-labels", (page) =>
      expectEachTapActivatesOnce(page, "long-labels"),
    );
  });
});
