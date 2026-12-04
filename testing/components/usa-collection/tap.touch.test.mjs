import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-collection/fixture.mjs";
import { expectCollectionFits } from "#components/usa-collection/fit.mjs";
import {
  activations,
  layouts,
  links,
} from "#components/usa-collection/collection.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each title link in turn, wrapped titles included.
 * Expected: the collection fits the narrow viewport, and each tap lands on
 * the tapped title link and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page, variant) {
  const layout = layouts[variant];
  await expectCollectionFits(page, variant);
  const touches = await recordTouches(page, {
    within: links,
    describe: "text",
  });
  for (const link of await page.locator(links).all()) await link.tap();
  expect(await touches.events()).toMatchObject(
    layout.map(({ title }) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: title,
    })),
  );
  expect(
    await activations(page),
    "Each tap must activate its title link once",
  ).toEqual(layout.map((_, index) => index));
}

describe("default variant", () => {
  test("[CL-T01] A single-finger tap activates each title link once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("fancy-date variant", () => {
  test("[CL-T01] A single-finger tap activates each title link once", async () => {
    await withDevicePage("fancy-date", (page) =>
      expectEachTapActivatesOnce(page, "fancy-date"),
    );
  });
});

describe("media variant", () => {
  test("[CL-T01] A single-finger tap activates each title link once", async () => {
    await withDevicePage("media", (page) =>
      expectEachTapActivatesOnce(page, "media"),
    );
  });
});

describe("only-headers variant", () => {
  test("[CL-T01] A single-finger tap activates each title link once", async () => {
    await withDevicePage("only-headers", (page) =>
      expectEachTapActivatesOnce(page, "only-headers"),
    );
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
   * Scenario: a consumer script also activates a title link when a finger
   * touches it, then the tap check runs.
   * Expected: the check rejects the second activation of each tapped title.
   */
  test("[CL-T01] A title link that also activates on touch fails the tap check", async () => {
    await withDevicePage("default", async (page) => {
      await page.evaluate(() => {
        document.addEventListener(
          "touchstart",
          (event) => {
            const link = event.target.closest(".usa-collection__heading a");
            if (link)
              window.collectionClicks.push(
                [
                  ...document.querySelectorAll(".usa-collection__heading a"),
                ].indexOf(link),
              );
          },
          { capture: true, passive: true },
        );
      });
      await expect(expectEachTapActivatesOnce(page, "default")).rejects.toThrow(
        "Each tap must activate its title link once",
      );
    });
  });
});
