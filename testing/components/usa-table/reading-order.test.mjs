import { describe } from "vitest";
import { test, expect } from "#components/usa-table/browser.mjs";
import { narrowViewport, removeAuthorStyles } from "#support/layout.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  ascendingRows,
  example,
  expectSortedBy,
  sortButtonFor,
  stackedCellCount,
  tables,
  typesColumns,
  typesTable,
} from "#components/usa-table/assertions.mjs";

const documentColumns = ["Document title", "Description", "Year"];

const documentRows = [
  "Declaration of Independence",
  "Bill of Rights",
  "Declaration of Sentiments",
  "Emancipation Proclamation",
];

/**
 * Scenario: remove author CSS and read the accessibility tree of `table` in
 * order.
 * Expected: the caption comes first, then each column header left to right,
 * then each row header in the order the rows are shown.
 */
async function expectReadingOrderWithoutCss(
  page,
  table,
  { caption, columns, rows },
) {
  await removeAuthorStyles(page);
  await expectAriaOrder(table, [
    `caption: ${caption}`,
    // Open-ended: a sortable header's name continues after its visible text.
    ...columns.map((column) => `columnheader "${column}`),
    ...rows.map((row) => `rowheader "${row}"`),
  ]);
}

/**
 * Scenario: at 320px, where the stacked table shows each cell as a block,
 * measure every body cell in reading order.
 * Expected: each cell is shown below the one read before it, row by row,
 * so the stacked layout keeps the reading order.
 */
async function expectStackedCellsInReadingOrder(page) {
  const cells = await example(page)
    .locator("tbody :is(th, td)")
    .evaluateAll((elements) =>
      elements.map((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return {
          x,
          y,
          width,
          height,
          display: getComputedStyle(element).display,
        };
      }),
    );
  expect(cells, "Body cells").toHaveLength(stackedCellCount);
  expect(
    cells.map(({ display }) => display),
    "Body cell display at 320px",
  ).toEqual(Array(stackedCellCount).fill("block"));
  expectFlowOrder(cells, { description: "Stacked cells", stacked: true });
}

describe("default variant", () => {
  test("[TB-O01] Caption, column headers and rows read in order without CSS", async ({
    page,
    openTable,
  }) => {
    await openTable("default");
    await expectReadingOrderWithoutCss(page, tables(page), {
      caption: "Bordered table",
      columns: documentColumns,
      rows: documentRows,
    });
  });

  /**
   * Scenario: move the header row group after the body, where the browser
   * still paints it at the top of the table.
   * Expected: the reading order check rejects the first row header read
   * before the column headers.
   */
  test(
    "[TB-O01] A header row read after the body rows fails the reading order check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("default");
      await tables(page).evaluate((table) =>
        table.append(table.querySelector("thead")),
      );
      await expect(
        expectReadingOrderWithoutCss(page, tables(page), {
          caption: "Bordered table",
          columns: documentColumns,
          rows: documentRows,
        }),
      ).rejects.toThrow(
        'rowheader "Declaration of Independence" must follow the part before it',
      );
    },
  );
});

describe("sortable variant", () => {
  test("[TB-O01] Caption, column headers and rows read in sorted order without CSS", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await sortButtonFor(typesTable(page), "Month").click();
    await expectSortedBy(typesTable(page), "Month", "ascending");
    await expectReadingOrderWithoutCss(page, typesTable(page), {
      caption: "Sortable striped table with various content types",
      columns: typesColumns,
      rows: ascendingRows.Month,
    });
  });
});

describe("consumer stacked page example", () => {
  test("[TB-O02] Stacked cells are shown in the order they are read at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-page");
    await expectStackedCellsInReadingOrder(page);
  });

  /**
   * Scenario: at 320px, lay out each stacked row as a reversed flex column,
   * so its cells are shown bottom to top.
   * Expected: the reading order check rejects the second cell shown above
   * the first.
   */
  test(
    "[TB-O02] A stacked row shown in reverse order fails the reading order check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await page.setViewportSize(narrowViewport);
      await openTable("stacked-page");
      await page.addStyleTag({
        content:
          ".usa-table--stacked tbody tr { display: flex !important; flex-direction: column-reverse !important; }",
      });
      await expect(expectStackedCellsInReadingOrder(page)).rejects.toThrow(
        "Stacked cells: item 2 is not below item 1",
      );
    },
  );
});

describe("consumer stacked header page example", () => {
  test("[TB-O02] Stacked cells are shown in the order they are read at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-header-page");
    await expectStackedCellsInReadingOrder(page);
  });
});
