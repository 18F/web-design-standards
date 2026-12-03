import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import { expectValidMarkup } from "#support/markup.mjs";
import {
  readoutLocator,
  sliderId,
} from "#components/usa-range-slider/slider.mjs";

describe("default variant", () => {
  test("[RS-M01-consumer] The page keeps valid structure and unique IDs after USWDS adds the painted value", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    expect(await readoutLocator(page).count()).toBe(1);
    await expectValidMarkup(await page.content(), "Scripted page");
  });

  /**
   * Scenario: the painted value USWDS adds is given the slider's id.
   * Expected: the validator reports no-dup-id on the serialized page.
   */
  test(
    "[RS-M01-consumer] A duplicated painted value ID fails validation",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await readoutLocator(page).evaluate((element, id) => {
        element.id = id;
      }, sliderId);
      await expect(
        expectValidMarkup(await page.content(), "Scripted page"),
      ).rejects.toThrow(/no-dup-id/);
    },
  );
});

describe("consumer review example", () => {
  test("[RS-M01-consumer] The page keeps valid structure and unique IDs during review", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("review");
    await page.getByRole("button", { name: "Review pledge" }).click();
    expect(await page.locator("#pledge-summary").innerText()).toBe(
      "Pledge: 20 of 100.",
    );
    await expectValidMarkup(await page.content(), "Scripted page");
  });
});
