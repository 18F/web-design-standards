import { describe, expect, test } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-site-alert/fixture.mjs";
import { expectMessageFits } from "#components/usa-site-alert/fit.mjs";
import { alerts, links } from "#components/usa-site-alert/site-alert.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });
const clicks = recordsOf("siteAlertClicks");

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each link in turn.
 * Expected: the message fits the narrow viewport, and each tap lands on the
 * tapped link and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page, variant) {
  const labels = alerts[variant].links;
  await expectMessageFits(page, variant);
  const touches = await recordTouches(page, {
    within: links,
    describe: "text",
  });
  for (const link of await page.locator(links).all()) await link.tap();
  expect(await touches.events(), "Touch starts").toMatchObject(
    labels.map((label) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  expect(await clicks(page), "Links activated by the taps").toEqual(
    labels.map((_, index) => index),
  );
}

describe("default variant", () => {
  test("[SA-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("default", (page) =>
      expectEachTapActivatesOnce(page, "default"),
    );
  });
});

describe("info variant", () => {
  test("[SA-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("info", (page) =>
      expectEachTapActivatesOnce(page, "info"),
    );
  });
});

describe("emergency variant", () => {
  test("[SA-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("emergency", (page) =>
      expectEachTapActivatesOnce(page, "emergency"),
    );
  });
});

describe("emergency-list variant", () => {
  test("[SA-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("emergency-list", (page) =>
      expectEachTapActivatesOnce(page, "emergency-list"),
    );
  });
});

describe("emergency-no-header variant", () => {
  test("[SA-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("emergency-no-header", (page) =>
      expectEachTapActivatesOnce(page, "emergency-no-header"),
    );
  });
});

describe("emergency-no-icon variant", () => {
  test("[SA-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("emergency-no-icon", (page) =>
      expectEachTapActivatesOnce(page, "emergency-no-icon"),
    );
  });
});

describe("emergency-slim variant", () => {
  test("[SA-T01] A single-finger tap activates each link once", async () => {
    await withDevicePage("emergency-slim", (page) =>
      expectEachTapActivatesOnce(page, "emergency-slim"),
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
   * Scenario: on an emulated phone, the links also activate when a touch
   * starts on them.
   * Expected: the tap check rejects the second activation from one tap.
   */
  test("[SA-T01] A link that activates on touch start fails the tap check", async () => {
    await withDevicePage("emergency-list", async (page) => {
      await page.evaluate(() =>
        document.addEventListener("touchstart", (event) =>
          event.target.closest(".usa-site-alert a")?.click(),
        ),
      );
      await expect(
        expectEachTapActivatesOnce(page, "emergency-list"),
      ).rejects.toThrow("Links activated by the taps");
    });
  });
});
