import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-button-group/fixture.mjs";
import { clicks } from "#components/usa-button/activation.mjs";
import { enabledSelector } from "#components/usa-button/assertions.mjs";
import { expectButtonsFit } from "#components/usa-button-group/assertions.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Tap each control at `selector` in turn, `force` skipping Playwright's
 * actionability wait for native disabled buttons, and expect one trusted
 * single-finger touchstart on each. Returns the tapped labels.
 */
async function tapEach(page, selector, { force = false } = {}) {
  const touches = await recordTouches(page, {
    within: ".usa-button",
    describe: "text",
  });
  const controls = await page.locator(selector).all();
  expect(controls.length, `Controls matching ${selector}`).toBeGreaterThan(0);
  const labels = [];
  for (const control of controls) {
    labels.push((await control.textContent()).trim());
    await control.tap({ force });
  }
  expect(await touches.events(), "Touches").toMatchObject(
    labels.map((label) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: label,
    })),
  );
  return labels;
}

/**
 * Scenario: at the emulated device width, a trusted single-finger tap on
 * each enabled button and link in turn.
 * Expected: the groups fit the narrow viewport, and each tap lands on the
 * tapped control and activates it exactly once.
 */
async function expectEachTapActivatesOnce(page) {
  await expectButtonsFit(page);
  const labels = await tapEach(page, enabledSelector);
  expect(await clicks(page), "Clicks after tapping each control").toEqual(
    labels,
  );
}

/**
 * Scenario: a trusted tap on each disabled or aria-disabled button.
 * Expected: each touch lands on the tapped button, and no click reaches the
 * page.
 */
async function expectUnavailableTapsDoNothing(page) {
  await tapEach(
    page,
    '.usa-button:disabled, .usa-button[aria-disabled="true"]',
    { force: true },
  );
  expect(await clicks(page), "Clicks after tapping each control").toEqual([]);
}

describe("default variant", () => {
  test("[BG-T01] A single-finger tap activates each enabled control once", async () => {
    await withDevicePage("default", expectEachTapActivatesOnce);
  });
});

describe("segmented variant", () => {
  test("[BG-T01] A single-finger tap activates each enabled control once", async () => {
    await withDevicePage("segmented", expectEachTapActivatesOnce);
  });
});

describe("text-wrapping variant", () => {
  test("[BG-T01] A single-finger tap activates each enabled control once", async () => {
    await withDevicePage("text-wrapping", expectEachTapActivatesOnce);
  });
});

describe("nested variant", () => {
  test("[BG-T01] A single-finger tap activates each enabled control once", async () => {
    await withDevicePage("nested", expectEachTapActivatesOnce);
  });
});

describe("disabled configuration", () => {
  test("[BG-T01] A tap on an unavailable button sends no click", async () => {
    await withDevicePage("disabled", expectUnavailableTapsDoNothing);
  });
});

describe("aria-disabled configuration", () => {
  /**
   * Scenario: a trusted tap on the aria-disabled Continue button.
   * Expected: no click reaches the page.
   */
  test(
    "[BG-T01] A tap on an unavailable button sends no click",
    { tags: ["BG-ARIA-DISABLED"] },
    async () => {
      await withDevicePage("aria-disabled", expectUnavailableTapsDoNothing);
    },
  );
});

describe("segmented-disabled configuration", () => {
  test("[BG-T01] A tap on an unavailable button sends no click", async () => {
    await withDevicePage("segmented-disabled", expectUnavailableTapsDoNothing);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the Continue button also clicks itself
   * when a touch starts on it.
   * Expected: the tap check rejects the second click from one tap.
   */
  test(
    "[BG-T01] A button that clicks on touch start fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page
          .getByRole("button", { name: "Continue" })
          .evaluate((button) =>
            button.addEventListener("touchstart", () => button.click()),
          );
        await expect(expectEachTapActivatesOnce(page)).rejects.toThrow(
          /Clicks after tapping each control/,
        );
      });
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: on an emulated phone, stop clicks on the aria-disabled
   * Continue button before the page sees them, as an author's handler would.
   * Expected: the unavailable tap check accepts it, so its rejection of the
   * shipped button is not a measuring fault.
   */
  test(
    "[BG-T01] An aria-disabled button that blocks clicks passes the unavailable tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("aria-disabled", async (page) => {
        await page.evaluate(() =>
          window.addEventListener(
            "click",
            (event) => {
              if (!event.target.closest?.('.usa-button[aria-disabled="true"]'))
                return;
              event.preventDefault();
              event.stopImmediatePropagation();
            },
            true,
          ),
        );
        await expectUnavailableTapsDoNothing(page);
      });
    },
  );
});
