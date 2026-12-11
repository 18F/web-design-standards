import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-card/fixture.mjs";
import { expectCardsFit, layouts, links } from "#components/usa-card/cards.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });
const clicks = recordsOf("cardClicks");

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on the
 * link in each card in turn.
 * Expected: the cards fit the narrow viewport, and each tap lands on the
 * tapped card's link and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page, variant) {
  const layout = layouts[variant];
  await expectCardsFit(page, variant);
  const touches = await recordTouches(page, {
    within: links,
    describe: (link) =>
      link.closest(".usa-card").querySelector(".usa-card__heading").textContent,
  });
  for (const link of await page.locator(links).all()) await link.tap();
  expect(await touches.events(), "Touches on the card links").toMatchObject(
    layout.map(({ title }) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: title,
    })),
  );
  expect(await clicks(page), "Card links activated").toEqual(
    layout.map((_, index) => index),
  );
}

describe("default variant", () => {
  test("[CD-T01] A single-finger tap activates each card link once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("flag variant", () => {
  test("[CD-T01] A single-finger tap activates each card link once", async () => {
    await withDevicePage("flag", (page) =>
      expectEachTapActivatesOnce(page, "flag"),
    );
  });
});

describe("media variant", () => {
  test("[CD-T01] A single-finger tap activates each card link once", async () => {
    await withDevicePage("media", (page) =>
      expectEachTapActivatesOnce(page, "media"),
    );
  });
});

describe("test variant", () => {
  test("[CD-T01] A single-finger tap activates each card link once", async () => {
    await withDevicePage("test", (page) =>
      expectEachTapActivatesOnce(page, "test"),
    );
  });
});
