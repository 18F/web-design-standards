import { describe } from "vitest";
import { test, expect } from "#components/usa-prose/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  expectFlowOrder,
  expectReadingOrder,
} from "#support/reading-order.mjs";

/**
 * The demo headings, every paragraph and heading of both examples, and the
 * sample's two top-level lists and its table: 17 blocks.
 */
const blocks = (page) =>
  page.locator(
    "#prose-example :is(h1, h2, h3, h4, h5, p), #prose-example .usa-prose > :is(ul, ol, table)",
  );
const blockCount = 17;

/**
 * Scenario: measure every block, then the items of each of the five lists,
 * nested lists included.
 * Expected: each block is shown on its own line below the one read before
 * it, and in every list each item is shown below the item read before it, so
 * the order the page is read in matches the order it is shown in.
 */
async function expectShownInReadingOrder(page) {
  await expectReadingOrder(blocks(page), {
    count: blockCount,
    lines: Array(blockCount).fill(1),
  });
  const lists = await page
    .locator("#prose-example .usa-prose :is(ul, ol)")
    .evaluateAll((elements) =>
      elements.map((list) =>
        [...list.children].map((item) => item.getBoundingClientRect().toJSON()),
      ),
    );
  expect(lists.length, "List count").toBe(5);
  for (const [index, items] of lists.entries()) {
    expect(items.length, `List ${index + 1} item count`).toBeGreaterThan(1);
    expectFlowOrder(items, { description: `List ${index + 1}`, stacked: true });
  }
}

describe("default variant", () => {
  test("[PR-O01] Headings, paragraphs, lists and the table are shown in reading order at 1280px", async ({
    page,
    openProse,
  }) => {
    await openProse();
    await expectShownInReadingOrder(page);
  });

  test("[PR-O01] Headings, paragraphs, lists and the table are shown in reading order at 320px", async ({
    page,
    openProse,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProse();
    await expectShownInReadingOrder(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 */
describe("negative controls", () => {
  /**
   * Scenario: the sample section is laid out as a reversed flex column, so
   * its blocks are shown bottom to top.
   * Expected: the reading order check rejects blocks shown out of order.
   */
  test(
    "[PR-O01] A section shown in reverse order fails the reading order check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await openProse();
      await page.addStyleTag({
        content:
          ".usa-prose:has(h1) { display: flex !important; flex-direction: column-reverse !important; }",
      });
      await expect(expectShownInReadingOrder(page)).rejects.toThrow(
        "Blocks must be shown in the order they are read",
      );
    },
  );

  /**
   * Scenario: the numbered list is laid out as a reversed flex column, so its
   * items are shown bottom to top.
   * Expected: the reading order check rejects its second item shown above
   * the first.
   */
  test(
    "[PR-O01] A list shown in reverse order fails the reading order check",
    { tags: ["control"] },
    async ({ page, openProse }) => {
      await openProse();
      await page.addStyleTag({
        content:
          ".usa-prose > ol { display: flex !important; flex-direction: column-reverse !important; }",
      });
      await expect(expectShownInReadingOrder(page)).rejects.toThrow(
        "List 4: item 2 is not below item 1",
      );
    },
  );
});
