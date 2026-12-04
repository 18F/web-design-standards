import { describe } from "vitest";
import { test, expect } from "#components/usa-list/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectFlowOrder } from "#support/reading-order.mjs";

/**
 * The ordinal values of an ordered list's items follow HTML's rules: they
 * start at 1 and count up unless the list is reversed, has a start or an item
 * sets a value.
 */
const ordinalSettings = (list) => ({
  start: list.start,
  reversed: list.reversed,
  itemValues: [...list.children].map((item) => item.getAttribute("value")),
  markers: [...list.children].map((item) => getComputedStyle(item).display),
  style: getComputedStyle(list).listStyleType,
});

/**
 * Within each top-level list, items stack top to bottom in DOM order, and
 * each list sits to the right of or below the list before it, so the reading
 * order matches the order the lists and items are shown in.
 */
async function expectReadingOrderMatchesLayout(page) {
  const lists = await page.locator(".usa-list").evaluateAll((elements) =>
    elements
      .filter((list) => !list.parentElement.closest(".usa-list"))
      .map((list) => ({
        box: list.getBoundingClientRect().toJSON(),
        items: [...list.children].map((item) =>
          item.getBoundingClientRect().toJSON(),
        ),
      })),
  );
  expect(lists.length, "Top-level list count").toBeGreaterThan(0);
  for (const [index, { items }] of lists.entries()) {
    expect(items.length, `List ${index + 1} item count`).toBeGreaterThan(1);
    expectFlowOrder(items, { description: `List ${index + 1}`, stacked: true });
  }
  expectFlowOrder(
    lists.map(({ box }) => box),
    { description: "Top-level lists" },
  );
}

describe("default variant", () => {
  /**
   * Scenario: the 1280px desktop layout, where the lists sit in three columns.
   * Expected: DOM order, which screen readers follow, matches the visual
   * order.
   */
  test("[LS-O01] Items and lists read in the order they are shown at 1280px", async ({
    page,
    openList,
  }) => {
    await openList();
    await expectReadingOrderMatchesLayout(page);
  });

  test("[LS-O01] Items and lists read in the order they are shown when the columns stack at 320px", async ({
    page,
    openList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openList();
    await expectReadingOrderMatchesLayout(page);
  });

  /**
   * Scenario: the ordered list is laid out as a reversed flex column, so its
   * items are shown bottom to top.
   * Expected: the reading order check rejects the second item shown above
   * the first.
   */
  test(
    "[LS-O01] A list whose items are shown in reverse order fails the reading order check",
    { tags: ["control"] },
    async ({ page, openList }) => {
      await openList();
      await page.addStyleTag({
        content:
          "ol.usa-list { display: flex !important; flex-direction: column-reverse !important; }",
      });
      await expect(expectReadingOrderMatchesLayout(page)).rejects.toThrow(
        "item 2 is not below item 1",
      );
    },
  );

  /**
   * Expected: the numbered items are list items numbered 1, 2, 3 in DOM
   * order, so the numbers read in the same order as the items.
   * Source: https://html.spec.whatwg.org/multipage/grouping-content.html#ordinal-value
   */
  test("[LS-O02] Ordered list items are numbered from 1 upward in reading order", async ({
    page,
    openList,
  }) => {
    await openList();
    expect(await page.locator("ol.usa-list").evaluate(ordinalSettings)).toEqual(
      {
        start: 1,
        reversed: false,
        itemValues: [null, null, null],
        markers: ["list-item", "list-item", "list-item"],
        style: "decimal",
      },
    );
  });
});

describe("consumer nested example", () => {
  test("[LS-O01] Parent items and their nested lists read in the order they are shown", async ({
    page,
    openList,
  }) => {
    await openList("nested");
    await expectReadingOrderMatchesLayout(page);
  });
});
