import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-pagination/fixture.mjs";
import { expectListsFit } from "#components/usa-pagination/fit.mjs";
import {
  clicks,
  controlAt,
  controls,
  shownItems,
} from "#components/usa-pagination/pagination.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: at the emulated device width, where the arrows are hidden, a
 * trusted single-finger tap on each page in turn.
 * Expected: the lists fit the viewport, and each tap lands on the tapped
 * page and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page, variant) {
  await expectListsFit(page, {
    count: (await shownItems(page, variant)).length,
  });
  const shown = await shownItems(page, variant, { controlsOnly: true });
  const touches = await recordTouches(page, {
    within: controls,
    describe: (element) => element.getAttribute("aria-label").trim(),
  });
  for (const control of shown) await controlAt(page, control).tap();
  expect(await touches.events()).toMatchObject(
    shown.map(({ label }) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await clicks(page)).toEqual(shown.map(({ label }) => label));
}

describe("default variant", () => {
  test("[PG-T01] A single-finger tap activates each page once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("unbounded variant", () => {
  test("[PG-T01] A single-finger tap activates each page once", async () => {
    await withDevicePage("unbounded", (page) =>
      expectEachTapActivatesOnce(page, "unbounded"),
    );
  });
});

describe("buttons variant", () => {
  test("[PG-T01] A single-finger tap activates each page once", async () => {
    await withDevicePage("buttons", (page) =>
      expectEachTapActivatesOnce(page, "buttons"),
    );
  });
});

describe("test-elements variant", () => {
  test("[PG-T01] A single-finger tap activates each page once", async () => {
    await withDevicePage("test-elements", (page) =>
      expectEachTapActivatesOnce(page, "test-elements"),
    );
  });
});
