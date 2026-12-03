import { describe, expect, test } from "vitest";
import { nextFrames } from "#support/isolation.mjs";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-alert/fixture.mjs";
import { expectAlertTextFits } from "#components/usa-alert/fit.mjs";
import {
  alertLinks,
  clicks,
  storyLink,
} from "#components/usa-alert/alerts.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on the
 * alert's link.
 * Expected: the alert's text fits the narrow viewport, and the tap lands on
 * the link and activates it exactly once.
 */
async function expectTapActivatesOnce(page, variant) {
  await expectAlertTextFits(page, variant);
  const touches = await recordTouches(page, {
    within: alertLinks,
    describe: "text",
  });
  await page.locator(alertLinks).tap();
  await nextFrames(page);
  expect(await touches.events(), "Touch starts").toMatchObject([
    { type: "touchstart", count: 1, trusted: true, target: storyLink },
  ]);
  expect(await clicks(page), "Links activated by the tap").toEqual([storyLink]);
}

describe("default variant", () => {
  test("[AL-T01] A single-finger tap activates the alert's link once", async () => {
    await withDevicePage("default", (page) =>
      expectTapActivatesOnce(page, "default"),
    );
  });
});

describe("error variant", () => {
  test("[AL-T01] A single-finger tap activates the alert's link once", async () => {
    await withDevicePage("error", (page) =>
      expectTapActivatesOnce(page, "error"),
    );
  });
});

describe("slim variant", () => {
  test("[AL-T01] A single-finger tap activates the alert's link once", async () => {
    await withDevicePage("slim", (page) =>
      expectTapActivatesOnce(page, "slim"),
    );
  });
});

describe("test variant", () => {
  test("[AL-T01] A single-finger tap activates the alert's link once", async () => {
    await withDevicePage("test", (page) =>
      expectTapActivatesOnce(page, "test"),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the alert's link also records an
   * activation when a touch starts on it.
   * Expected: the tap check rejects the second activation from one tap.
   */
  test(
    "[AL-T01] A link that also activates on touch start fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("error", async (page) => {
        await page
          .locator(alertLinks)
          .evaluate((link) =>
            link.addEventListener("touchstart", () =>
              window.alertClicks.push(link.textContent.trim()),
            ),
          );
        await expect(expectTapActivatesOnce(page, "error")).rejects.toThrow(
          /Links activated by the tap/,
        );
      });
    },
  );
});
