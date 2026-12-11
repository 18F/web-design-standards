import { describe, expect, test } from "vitest";
import {
  centerOf,
  pointOutside,
  recordTouches,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-tooltip/fixture.mjs";
import {
  clicks,
  expectShown,
  perceivedLabel,
  shipped,
  triggerAt,
} from "#components/usa-tooltip/tooltips.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each trigger in turn, each followed by a tap on empty page beside it.
 * Expected: each tap lands on the tapped trigger, shows its tooltip alone and
 * activates the trigger exactly once, and the tap beside it hides the
 * tooltip, so a touch user can read and dismiss every tooltip.
 */
async function expectEachTapShowsTooltip(page, variant) {
  const touches = await recordTouches(page, {
    within: ".usa-tooltip__trigger",
    describe: perceivedLabel,
  });
  const labels = shipped[variant].map(({ name }) => name);
  for (const [index, label] of labels.entries()) {
    const point = await centerOf(triggerAt(page, index));
    await triggerAt(page, index).tap();
    await expectShown(page, [index], `after a tap on ${label}`);
    const away = await pointOutside(page, point, ".usa-tooltip");
    await page.touchscreen.tap(away.x, away.y);
    await expectShown(page, [], `after a tap beside ${label}`);
  }
  expect(await touches.events(), "Touch starts").toMatchObject(
    labels.flatMap((label) =>
      [label, null].map((target) => ({
        type: "touchstart",
        count: 1,
        trusted: true,
        target,
      })),
    ),
  );
  expect(await clicks(page), "Clicks").toEqual(labels);
}

describe("default variant", () => {
  test("[TT-T01] A single-finger tap shows each trigger's tooltip and activates it once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapShowsTooltip(page, "default"),
    );
  });
});

describe("utility variant", () => {
  test("[TT-T01] A single-finger tap shows each trigger's tooltip and activates it once", async () => {
    await withDevicePage("utility", (page) =>
      expectEachTapShowsTooltip(page, "utility"),
    );
  });
});

describe("test pattern", () => {
  /**
   * Scenario: tap each footer link and button in turn, including the RSS Feed
   * link and the button with the long tooltip.
   * Expected: each tap shows its tooltip and activates its trigger once,
   * without the page scrolling out from under the finger.
   */
  test(
    "[TT-T01] A single-finger tap shows each trigger's tooltip and activates it once",
    { tags: ["TT-LONG-TOOLTIP-TAP-SCROLL"] },
    async () => {
      await withDevicePage("test", (page) =>
        expectEachTapShowsTooltip(page, "test"),
      );
    },
  );
});

describe("no-wrapper test pattern", () => {
  test("[TT-T01] A single-finger tap shows each trigger's tooltip and activates it once", async () => {
    await withDevicePage("no-wrapper", (page) =>
      expectEachTapShowsTooltip(page, "no-wrapper"),
    );
  });
});
