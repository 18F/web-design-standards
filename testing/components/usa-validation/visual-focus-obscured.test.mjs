import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { expectFocus, isFocused } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  code,
  comment,
  fieldLocator,
  submitButton,
} from "#components/usa-validation/validation.mjs";

/**
 * Scenario: on a 390 by 650px page with a sticky header, Tab from the control
 * before the example onto the field, then onto the submit button.
 * Expected: each comes into view below the header. A text field scrolls only
 * until its caret shows, so it may extend past the bottom of the viewport,
 * but its top edge is on screen and the header covers none of it; the button
 * shows in full.
 */
async function expectFocusedBelowStickyHeader(page, field) {
  await page.keyboard.press("Tab");
  await expectFocus(page, "before-validation");
  await page.keyboard.press("Tab");
  await expectFocus(page, field.id);
  await expectClearOfStickyHeader(fieldLocator(page, field), {
    hit: "top",
    tall: true,
  });
  await page.keyboard.press("Tab");
  expect(
    await isFocused(submitButton(page)),
    "The submit button must have focus after Tab from the field",
  ).toBe(true);
  await expectClearOfStickyHeader(submitButton(page));
}

describe("default variant", () => {
  test("[VL-V10] The focused field and submit button stay visible below the sticky header", async ({
    page,
    openValidation,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openValidation("default", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page, code);
  });
});

describe("textarea variant", () => {
  test("[VL-V10] The focused field and submit button stay visible below the sticky header", async ({
    page,
    openValidation,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openValidation("textarea", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page, comment);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the sticky header grows to the full viewport height.
   * Expected: the sticky header check rejects the focused code field.
   */
  test(
    "[VL-V10] A header that fills the viewport fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await page.setViewportSize(stickyViewport);
      await openValidation("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { min-height: 100vh !important; }",
      });
      await expect(expectFocusedBelowStickyHeader(page, code)).rejects.toThrow(
        /code must be visible and not covered by the sticky header/,
      );
    },
  );
});
