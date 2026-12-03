import { describe } from "vitest";
import { test, expect } from "#components/usa-search/browser.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  example,
  field,
  layoutWidths,
  stories,
  submit,
  viewportAt,
} from "#components/usa-search/assertions.mjs";

/**
 * Scenario: at each layout width, compare the field's and the button's
 * rendered positions, then read the accessibility tree of the example.
 * Expected: the button is shown to the right of the field or below it, and
 * the tree reads the search box before the button.
 */
async function expectFieldReadsFirst(page, variant) {
  const { label } = stories[variant];
  for (const width of layoutWidths) {
    await page.setViewportSize(viewportAt(width));
    expectFlowOrder(
      [await field(page).boundingBox(), await submit(page).boundingBox()],
      { description: `Search at ${width}px` },
    );
  }
  await expectAriaOrder(example(page), [
    `searchbox "${label}"`,
    `button "${label}"`,
  ]);
}

describe("default variant", () => {
  test("[SR-O01] The field reads before the button, which is shown after it", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectFieldReadsFirst(page, "default");
  });
});

describe("big variant", () => {
  test("[SR-O01] The field reads before the button, which is shown after it", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectFieldReadsFirst(page, "big");
  });
});

describe("small variant", () => {
  test("[SR-O01] The field reads before the button, which is shown after it", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectFieldReadsFirst(page, "small");
  });
});

describe("lang-es variant", () => {
  test("[SR-O01] The field reads before the button, which is shown after it", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectFieldReadsFirst(page, "lang-es");
  });
});

describe("big-lang-es variant", () => {
  test("[SR-O01] The field reads before the button, which is shown after it", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectFieldReadsFirst(page, "big-lang-es");
  });
});

describe("small-lang-es variant", () => {
  test("[SR-O01] The field reads before the button, which is shown after it", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectFieldReadsFirst(page, "small-lang-es");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the form lays its items out in reverse, so the button is shown to the left of the field.
   * Expected: the order check rejects the button shown before the field.
   */
  test(
    "[SR-O01] A button shown before the field fails the reading order check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search { flex-direction: row-reverse !important; }",
      });
      await expect(expectFieldReadsFirst(page, "default")).rejects.toThrow(
        /Search at 320px: item 2 is neither right of nor below item 1/,
      );
    },
  );
});
