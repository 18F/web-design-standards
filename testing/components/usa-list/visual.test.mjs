import { describe } from "vitest";
import { test, expect } from "#components/usa-list/browser.mjs";
import { expectTextContrast } from "#support/color.mjs";

/**
 * There are nine items, and each item's text has at least 4.5:1 contrast with
 * its background.
 */
async function expectItemContrast(page) {
  const items = page.locator(".usa-list li");
  expect(await items.count(), "Item count").toBe(9);
  for (const item of await items.all()) await expectTextContrast(item);
}

describe("default variant", () => {
  /**
   * Expected: item text in the unordered, ordered and unstyled lists has at
   * least 4.5:1 contrast with the page.
   */
  test("[LS-V01] Item text in all three lists has at least 4.5:1 contrast with its background", async ({
    page,
    openList,
  }) => {
    await openList();
    await expectItemContrast(page);
  });

  /**
   * Scenario: the ordered list's items are painted rgb(170, 170, 170).
   * Expected: the text contrast check rejects the pale items.
   */
  test(
    "[LS-V01] A pale item fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openList }) => {
      await openList();
      await page.addStyleTag({
        content: "ol.usa-list li { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectItemContrast(page)).rejects.toThrow(
        "must contrast at least 4.5:1 with its background",
      );
    },
  );
});
