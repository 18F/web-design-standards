import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-accordion/fixture.mjs";
import {
  buttonAt,
  expectOpenPanels,
  panelIds,
} from "#components/usa-accordion/assertions.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: trusted single-finger taps on the second button, the third, then
 * the third again.
 * Expected: each tap toggles exactly its own panel; single-select closes the
 * previously open panel. `open` lists the panels open after each tap.
 */
async function expectTapsToggle(page, { prefix = "", taps, open }) {
  const touches = await recordTouches(page, {
    within: ".usa-accordion__button",
    describe: "aria-controls",
  });
  await expectOpenPanels(page, [0]);
  for (const [step, index] of taps.entries()) {
    await buttonAt(page, index).tap();
    await expectOpenPanels(page, open[step]);
  }
  expect(await touches.events(), "Touch starts").toMatchObject(
    taps.map((index) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: panelIds(prefix)[index],
    })),
  );
}

describe("default variant", () => {
  test("[AC-T01] A single-finger tap toggles only its own panel", async () => {
    await withDevicePage("default", (page) =>
      expectTapsToggle(page, { taps: [1, 2, 2], open: [[1], [2], []] }),
    );
  });
});

describe("multiselectable variant", () => {
  test("[AC-T01] A single-finger tap toggles only its own panel", async () => {
    await withDevicePage("multiselectable", (page) =>
      expectTapsToggle(page, {
        prefix: "m-",
        taps: [1, 2, 2],
        open: [
          [0, 1],
          [0, 1, 2],
          [0, 1],
        ],
      }),
    );
  });
});
