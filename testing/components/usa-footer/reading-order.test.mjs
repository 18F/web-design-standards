import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";
import {
  resizeFooter,
  sectionButtons,
  signupField,
  socialLinks,
  textBlocks,
} from "#components/usa-footer/footer.mjs";

const readingItems = `${textBlocks}, ${socialLinks}, ${signupField}`;

// The boxes of the shown text blocks, social links and sign-up field, in
// document order, which is the order they are read in. Order needs at least
// two to compare.
async function shownBoxes(page) {
  const boxes = await page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)]
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return { x, y, width, height };
        }),
    readingItems,
  );
  expect(boxes.length, "Items in the reading order").toBeGreaterThan(1);
  return boxes;
}

/**
 * Scenario: compare document order with rendered position at 1280px, then at
 * 320px, where the big footer is read again with each section opened in
 * turn.
 * Expected: every text block, social link and the sign-up field shows to the
 * right of or below the one read before it.
 */
async function expectReadingOrderMatchesLayout(page) {
  expectFlowOrder(await shownBoxes(page), { description: "Footer at 1280px" });
  await resizeFooter(page, narrowViewport);
  expectFlowOrder(await shownBoxes(page), { description: "Footer at 320px" });
  for (const [index, button] of (await sectionButtons(page).all()).entries()) {
    await button.click();
    expectFlowOrder(await shownBoxes(page), {
      description: `Footer at 320px with section ${index + 1} open`,
    });
  }
}

describe("default variant", () => {
  test("[FT-O01] Reading order matches the visual order at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectReadingOrderMatchesLayout(page);
  });
});

describe("big variant", () => {
  test("[FT-O01] Reading order matches the visual order at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectReadingOrderMatchesLayout(page);
  });
});

describe("slim variant", () => {
  test("[FT-O01] Reading order matches the visual order at 1280px and 320px", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectReadingOrderMatchesLayout(page);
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
   * Scenario: lay the default footer's primary links out right to left, then
   * run the reading order check.
   * Expected: the check rejects the second link, shown left of the first.
   */
  test("[FT-O01] A primary link row laid out in reverse fails the reading order check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page.addStyleTag({
      content:
        ".usa-footer__nav > ul { flex-direction: row-reverse !important; }",
    });
    await expect(expectReadingOrderMatchesLayout(page)).rejects.toThrow(
      "Footer at 1280px: item 3 is neither right of nor below item 2",
    );
  });
});
