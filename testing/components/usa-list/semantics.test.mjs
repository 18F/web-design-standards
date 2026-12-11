import { describe } from "vitest";
import { test, expect } from "#components/usa-list/browser.mjs";

/**
 * Playwright computes these roles from the DOM and ARIA in every browser. It
 * does not apply WebKit's platform rule that can drop the list role when
 * list-style is none; only VoiceOver in the screen reader job observes that.
 */
const threeItems = (role, text) =>
  [`- ${role}:`, ...Array(3).fill(`  - listitem: ${text}`)].join("\n");

describe("default variant", () => {
  /** Expected: the bulleted list is a list of exactly three list items. */
  test("[LS-S01] The unordered list exposes a list role with three list items", async ({
    page,
    openList,
  }) => {
    await openList();
    expect(
      await page.locator("ul.usa-list:not(.usa-list--unstyled)").ariaSnapshot(),
    ).toBe(threeItems("list", "Unordered list item"));
  });

  test("[LS-S01] The ordered list exposes a list role with three list items", async ({
    page,
    openList,
  }) => {
    await openList();
    expect(await page.locator("ol.usa-list").ariaSnapshot()).toBe(
      threeItems("list", "Ordered list item"),
    );
  });

  test("[LS-S01] The unstyled list keeps its list role and three list items without markers", async ({
    page,
    openList,
  }) => {
    await openList();
    const list = page.locator(".usa-list--unstyled");
    expect(
      await list.evaluate((element) => getComputedStyle(element).listStyleType),
    ).toBe("none");
    expect(await list.ariaSnapshot()).toBe(
      threeItems("list", "Unstyled list item"),
    );
  });
});

describe("consumer nested example", () => {
  /**
   * Scenario: a plain list nested in an item of each styled list type.
   * Expected: each nested list is exposed inside its parent item.
   */
  test("[LS-S01-nested] Nested lists are exposed as lists inside their parent list item", async ({
    page,
    openList,
  }) => {
    await openList("nested");
    expect(await page.locator("#list-example").ariaSnapshot()).toBe(
      [
        "- list:",
        "  - listitem:",
        "    - text: First unordered item",
        "    - list:",
        "      - listitem: First nested item",
        "      - listitem: Second nested item",
        "  - listitem: Second unordered item",
        "- list:",
        "  - listitem:",
        "    - text: First ordered item",
        "    - list:",
        "      - listitem: First nested step",
        "      - listitem: Second nested step",
        "  - listitem: Second ordered item",
      ].join("\n"),
    );
  });
});
