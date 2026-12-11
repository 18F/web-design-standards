import { describe } from "vitest";
import { test, expect } from "#components/usa-search/browser.mjs";
import { expectFocus, isFocused } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import { field, submit } from "#components/usa-search/assertions.mjs";

/**
 * Scenario: on a 390 by 650px page with a sticky header, Tab from the control
 * before the example onto the field, then onto the button.
 * Expected: each scrolls fully into view below the header.
 */
async function expectFocusedBelowStickyHeader(page) {
  await page.keyboard.press("Tab");
  await expectFocus(page, "before-search");
  await page.keyboard.press("Tab");
  await expectFocus(page, await field(page).getAttribute("id"));
  await expectClearOfStickyHeader(field(page));
  await page.keyboard.press("Tab");
  expect(
    await isFocused(submit(page)),
    "The button must have focus after Tab from the field",
  ).toBe(true);
  await expectClearOfStickyHeader(submit(page));
}

describe("default variant", () => {
  test("[SR-V10] The focused field and button stay visible below the sticky header", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openSearch("default", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page);
  });
});

describe("big variant", () => {
  test("[SR-V10] The focused field and button stay visible below the sticky header", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openSearch("big", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page);
  });
});

describe("small variant", () => {
  test("[SR-V10] The focused field and button stay visible below the sticky header", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openSearch("small", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the sticky header grows to the full viewport height.
   * Expected: the sticky header check rejects the focused field.
   */
  test(
    "[SR-V10] A header that fills the viewport fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await page.setViewportSize(stickyViewport);
      await openSearch("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { min-height: 100vh !important; }",
      });
      await expect(expectFocusedBelowStickyHeader(page)).rejects.toThrow(
        /search-field must be visible and not covered by the sticky header/,
      );
    },
  );
});
