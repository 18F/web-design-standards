import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import {
  settledState,
  sliderState,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

describe("default variant", () => {
  test("[RS-A01] Axe reports no violations", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectNoAxeViolations(page);
  });

  test("[RS-A02] Axe reports no violations after a keyboard value change", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await tabToSlider(page);
    await page.keyboard.press("End");
    expect(await sliderState(page)).toEqual(settledState(100));
    await expectNoAxeViolations(page);
  });

  /**
   * Scenario: empty the slider's label.
   * Expected: axe reports the label rule.
   */
  test(
    "[RS-A01] A slider without a name fails the axe check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await page.locator('label[for="usa-range"]').evaluate((label) => {
        label.textContent = "";
      });
      await expect(expectNoAxeViolations(page)).rejects.toThrow(/id: 'label'/);
    },
  );
});

describe("disabled variant", () => {
  test("[RS-A01] Axe reports no violations", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[RS-A01] Axe reports no violations", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("unit configuration", () => {
  test("[RS-A01] Axe reports no violations", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("unit");
    await expectNoAxeViolations(page);
  });
});

describe("preposition configuration", () => {
  test("[RS-A01] Axe reports no violations", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("preposition");
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[RS-A02] Axe reports no violations", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("default", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer card example", () => {
  test("[RS-A02] Axe reports no violations", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("default", { layout: "card" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer review example", () => {
  test("[RS-A02] Axe reports no violations during review and after confirming", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("review");
    await page.getByRole("button", { name: "Review pledge" }).click();
    expect(await page.locator("#pledge-review").isVisible()).toBe(true);
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "Confirm pledge" }).click();
    expect(await page.locator("#pledge-receipt").innerText()).toBe(
      "Pledge confirmed. Pledge: 20 of 100.",
    );
    await expectNoAxeViolations(page);
  });
});
