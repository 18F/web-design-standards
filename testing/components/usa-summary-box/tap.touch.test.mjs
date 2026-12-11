import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-summary-box/fixture.mjs";
import { expectSummaryBoxFits } from "#components/usa-summary-box/fit.mjs";
import {
  clicks,
  labels,
  links,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior. At
 * both widths the second link wraps onto two lines.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each link in turn.
 * Expected: the summary box fits the narrow viewport, and each tap lands on
 * the tapped link and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page) {
  await expectSummaryBoxFits(page);
  const touches = await recordTouches(page, {
    within: links,
    describe: "text",
  });
  for (const link of await page.locator(links).all()) await link.tap();
  await nextFrames(page);
  expect(
    (await touches.events()).map(({ type, count, trusted, target }) => ({
      type,
      count,
      trusted,
      target,
    })),
    "Touch starts",
  ).toEqual(
    labels.map((label) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await clicks(page), "Activations after one tap on each link").toEqual(
    labels.map((_, index) => index),
  );
}

describe("default variant", () => {
  test("[SB-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("default", expectEachTapActivatesOnce);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the "frostbite" link also activates when
   * a touch starts on it.
   * Expected: the tap check rejects the second activation from one tap.
   */
  test(
    "[SB-T01] A link that activates on touch start fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page
          .locator(links)
          .nth(2)
          .evaluate((link) =>
            link.addEventListener("touchstart", () =>
              window.summaryBoxClicks.push(2),
            ),
          );
        await expect(expectEachTapActivatesOnce(page)).rejects.toThrow(
          /Activations after one tap on each link/,
        );
      });
    },
  );
});
