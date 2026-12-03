import { describe } from "vitest";
import { test, expect } from "#components/usa-layout-grid/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectReadingOrder } from "#support/reading-order.mjs";

const cells = '[class*="grid-col"]:not(:has([class*="grid-col"]))';
const cellCount = 18;
const documentationBlocks = ".usa-layout-docs__sidenav, #main-content";

const tablet = { width: 800, height: 800 };

describe("consumer grid example", () => {
  /**
   * Scenario: responsive, fixed, auto and fill columns, offsets, a large gap
   * and a nested grid at 320px, 800px and 1280px.
   * Expected: visual lines, read top to bottom and left to right, list the
   * innermost columns in DOM order, and each row has the documented number of
   * columns for that width.
   */
  test("[LG-O01] Columns are shown in reading order at 320px, where responsive columns stack", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLayoutGrid("grid");
    await expectReadingOrder(page.locator(cells), {
      count: cellCount,
      lines: [1, 1, 1, 1, 1, 1, 1, 2, 2, 1, 1, 2, 2, 1],
    });
  });

  test("[LG-O01] Columns are shown in reading order at 800px, in rows of two and three", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(tablet);
    await openLayoutGrid("grid");
    await expectReadingOrder(page.locator(cells), {
      count: cellCount,
      lines: [3, 2, 2, 2, 2, 1, 1, 2, 3],
    });
  });

  test("[LG-O01] Columns are shown in reading order at 1280px, in rows of up to four", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openLayoutGrid("grid");
    await expectReadingOrder(page.locator(cells), {
      count: cellCount,
      lines: [3, 4, 2, 2, 1, 1, 2, 3],
    });
  });

  /**
   * The grid never sets `order`, but the separate uswds-utilities order
   * classes can move a column.
   * Scenario: the third column gets `order-first` at 1280px.
   * Expected: the reading order check rejects the page.
   */
  test(
    "[LG-O01] A column moved first with the order-first utility fails the reading order check",
    { tags: ["control"] },
    async ({ page, openLayoutGrid }) => {
      await page.setViewportSize(desktopContext.viewport);
      await openLayoutGrid("grid");
      await page
        .locator(cells)
        .nth(2)
        .evaluate((cell) => cell.classList.add("order-first"));
      await expect(
        expectReadingOrder(page.locator(cells), {
          count: cellCount,
          lines: [3, 4, 2, 2, 1, 1, 2, 3],
        }),
      ).rejects.toThrow("Blocks must be shown in the order they are read");
    },
  );
});

/**
 * One sidenav is exposed to assistive technology, and the shown blocks read
 * in the order they appear. `shown` lists their tags in DOM order.
 */
async function expectDocumentationSequence(page, { lines, shown }) {
  expect(
    await page
      .getByRole("navigation", { name: "Secondary navigation" })
      .count(),
    "Exposed sidenav count",
  ).toBe(1);
  await expectReadingOrder(page.locator(documentationBlocks), {
    count: 2,
    lines,
  });
  expect(
    await page
      .locator(documentationBlocks)
      .evaluateAll((blocks) =>
        blocks
          .filter((block) => block.getClientRects().length > 0)
          .map((block) => block.tagName),
      ),
    "Shown block tags",
  ).toEqual(shown);
}

describe("default variant", () => {
  /**
   * Scenario: the shipped documentation page, which renders its sidenav
   * before and after the main content, at 320px, 800px and 1280px.
   * Expected: one sidenav is shown and exposed at each width, and it is read
   * where it is shown: after the main content below the desktop breakpoint,
   * before it and to its left from the breakpoint.
   */
  test("[LG-O02] The one exposed sidenav reads and shows after the main content at 320px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openLayoutGrid("default");
    await expectDocumentationSequence(page, {
      lines: [1, 1],
      shown: ["MAIN", "DIV"],
    });
  });

  test("[LG-O02] The one exposed sidenav reads and shows after the main content at 800px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(tablet);
    await openLayoutGrid("default");
    await expectDocumentationSequence(page, {
      lines: [1, 1],
      shown: ["MAIN", "DIV"],
    });
  });

  test("[LG-O02] The one exposed sidenav reads and shows before the main content, to its left, at 1280px", async ({
    page,
    openLayoutGrid,
  }) => {
    await page.setViewportSize(desktopContext.viewport);
    await openLayoutGrid("default");
    await expectDocumentationSequence(page, {
      lines: [2],
      shown: ["DIV", "MAIN"],
    });
  });
});
