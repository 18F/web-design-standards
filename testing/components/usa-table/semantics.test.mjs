import { describe } from "vitest";
import { test, expect } from "#components/usa-table/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  ascendingRows,
  expectSortedBy,
  scrollContainers,
  sortButtonFor,
  tables,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/**
 * The role and name Playwright's accessibility snapshot gives `locator`,
 * read from its first line.
 */
async function snapshotNode(locator) {
  const [first] = (await locator.ariaSnapshot()).split("\n");
  const match = first.match(/^- ([a-z]+)(?: "((?:[^"\\]|\\.)*)")?/);
  return match
    ? { role: match[1], name: (match[2] ?? "").replace(/\\(.)/g, "$1") }
    : { role: "", name: "" };
}

const visibleText = (locator) =>
  locator.evaluate((element) => element.innerText.replace(/\s+/g, " ").trim());

/**
 * Scenario: read each table's caption and the table's role and name.
 * Expected: every table is exposed as a table named by its caption text.
 */
async function expectTablesNamedByCaptions(page, count) {
  const all = await tables(page).all();
  expect(all, "Tables").toHaveLength(count);
  for (const [index, table] of all.entries()) {
    const caption = await visibleText(table.locator("caption"));
    expect(caption, `Table ${index + 1} caption`).not.toBe("");
    expect(
      await snapshotNode(table),
      `Table ${index + 1} role and name`,
    ).toEqual({ role: "table", name: caption });
  }
}

/**
 * Scenario: count each table's column headers, then each body row's row
 * headers and cells.
 * Expected: every column has a column header, and every body row starts with
 * one row header followed by a cell for each remaining column, so each data
 * cell has a column header and a row header.
 */
async function expectEveryCellHeaded(page, count) {
  const all = await tables(page).all();
  expect(all, "Tables").toHaveLength(count);
  for (const [index, table] of all.entries()) {
    const label = `Table ${index + 1}`;
    const columns = await table.locator("thead th").count();
    expect(columns, `${label} columns`).toBeGreaterThan(1);
    expect(
      await table.getByRole("columnheader").count(),
      `${label} column headers`,
    ).toBe(columns);
    const rows = await table.locator("tbody tr").all();
    expect(rows.length, `${label} body rows`).toBeGreaterThan(0);
    for (const [row, element] of rows.entries()) {
      expect(
        await element.getByRole("rowheader").count(),
        `${label} row ${row + 1} row headers`,
      ).toBe(1);
      expect(
        (await snapshotNode(element.locator(":scope > *").first())).role,
        `${label} row ${row + 1} first cell role`,
      ).toBe("rowheader");
      expect(
        await element.getByRole("cell").count(),
        `${label} row ${row + 1} data cells`,
      ).toBe(columns - 1);
    }
  }
}

/**
 * The order a sort button applies next: descending once its column is sorted
 * ascending, otherwise ascending.
 */
const nextOrder = async (header) =>
  (await header.getAttribute("aria-sort")) === "ascending"
    ? "descending"
    : "ascending";

/**
 * Scenario: read each sortable column's visible header text and the role and
 * name of the sort button inside it.
 * Expected: each header holds one button whose name contains the visible
 * header text and the order a press applies next.
 */
async function expectSortButtonsNamed(page, count) {
  const headers = await tables(page).locator("th[data-sortable]").all();
  expect(headers, "Sortable column headers").toHaveLength(count);
  for (const header of headers) {
    const text = await visibleText(header);
    const button = header.getByRole("button");
    expect(await button.count(), `"${text}" sort buttons`).toBe(1);
    const { role, name } = await snapshotNode(button);
    expect(role, `"${text}" sort button role`).toBe("button");
    expect(
      name.includes(text),
      `The "${text}" sort button name must include "${text}", not "${name}"`,
    ).toBe(true);
    const order = await nextOrder(header);
    expect(
      name.includes(order),
      `The "${text}" sort button name must include "${order}", not "${name}"`,
    ).toBe(true);
  }
}

/**
 * Scenario: click each types table column with a known order twice.
 * Expected: the first click shows the rows ascending and sets aria-sort
 * ascending on that header only, the second descending, and each sort button
 * name then states the order it applies next.
 */
async function expectClicksSortEachColumn(page) {
  const table = typesTable(page);
  for (const column of Object.keys(ascendingRows)) {
    await sortButtonFor(table, column).click();
    await expectSortedBy(table, column, "ascending");
    await expectSortButtonsNamed(page, 21);
    await sortButtonFor(table, column).click();
    await expectSortedBy(table, column, "descending");
    await expectSortButtonsNamed(page, 21);
  }
}

/**
 * Scenario: read each sortable column header's name, before and after a
 * sort.
 * Expected: every name starts with the header's visible text, so the column
 * header each data cell inherits is the one on screen.
 */
async function expectHeaderNamesStartWithText(page) {
  const headers = await tables(page).locator("th[data-sortable]").all();
  expect(headers.length, "Sortable column headers").toBeGreaterThan(0);
  for (const header of headers) {
    const text = await visibleText(header);
    const { role, name } = await snapshotNode(header);
    expect(role, `"${text}" header role`).toBe("columnheader");
    expect(
      name.startsWith(text),
      `The "${text}" column header name must start with "${text}", not "${name}"`,
    ).toBe(true);
  }
}

/**
 * Scenario: Tab reaches each scroll container; read its role and name.
 * Expected: each focusable container is exposed with a role and a non-empty
 * name, so a screen reader can say what the focus stop is.
 */
async function expectScrollContainersNamed(page, count) {
  const containers = await scrollContainers(page).all();
  expect(containers, "Scroll containers").toHaveLength(count);
  for (const [index, container] of containers.entries()) {
    expect(
      await container.getAttribute("tabindex"),
      `Scroll container ${index + 1} tabindex`,
    ).toBe("0");
    const [first] = (await container.ariaSnapshot()).split("\n");
    expect(
      /^- (?!table\b)[a-z]+ "[^"]+"/.test(first),
      `Scroll container ${index + 1} must have a role and a name, not "${first}"`,
    ).toBe(true);
  }
}

/**
 * Scenario: in a stacked table, read each data cell's role and name and each
 * row's row header.
 * Expected: every data cell is exposed as a cell whose name starts with its
 * column label, and every row keeps one row header named with its text.
 */
async function expectStackedCellsLabeled(page, cellCount) {
  const table = tables(page).first();
  expect((await snapshotNode(table)).role, "Table role").toBe("table");
  const cells = await table.locator("tbody td").all();
  expect(cells, "Data cells").toHaveLength(cellCount);
  for (const [index, cell] of cells.entries()) {
    const label = await cell.getAttribute("data-label");
    const { role, name } = await snapshotNode(cell);
    expect(role, `Cell ${index + 1} role`).toBe("cell");
    expect(
      name.startsWith(`${label} `),
      `Cell ${index + 1} name must start with its column label "${label}", not "${name}"`,
    ).toBe(true);
  }
  for (const [index, row] of (
    await table.locator("tbody tr").all()
  ).entries()) {
    const header = row.getByRole("rowheader");
    expect(await header.count(), `Row ${index + 1} row headers`).toBe(1);
    const text = await row
      .locator("th")
      .evaluate((element) => element.textContent.replace(/\s+/g, " ").trim());
    expect(
      (await snapshotNode(header)).name.endsWith(text),
      `Row ${index + 1} row header name must end with "${text}"`,
    ).toBe(true);
  }
}

describe("default variant", () => {
  test("[TB-S01] The table is named by its caption", async ({
    page,
    openTable,
  }) => {
    await openTable("default");
    await expectTablesNamedByCaptions(page, 1);
  });

  test("[TB-S02] Each data cell has a column header and a row header", async ({
    page,
    openTable,
  }) => {
    await openTable("default");
    await expectEveryCellHeaded(page, 1);
  });
});

describe("sortable variant", () => {
  test("[TB-S01] Each table is named by its caption", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectTablesNamedByCaptions(page, 3);
  });

  test("[TB-S02] Each data cell has a column header and a row header", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectEveryCellHeaded(page, 3);
  });

  test("[TB-S03] Each sort button is named with its column and the order it applies", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectSortButtonsNamed(page, 21);
  });

  test("[TB-S04] Each click sorts the rows and moves aria-sort to its column", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectClicksSortEachColumn(page);
  });

  test("[TB-S05] Each sortable column header name starts with its visible text", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectHeaderNamesStartWithText(page);
    await sortButtonFor(typesTable(page), "Month").click();
    await expectSortedBy(typesTable(page), "Month", "ascending");
    await expectHeaderNamesStartWithText(page);
  });

  /**
   * Scenario: read the role and name of each of the three focusable scroll
   * containers around the sortable tables.
   * Expected: each container has a role and a name.
   */
  test(
    "[TB-S06] Each focusable scroll container has a role and a name",
    { tags: ["TB-SCROLL-CONTAINER-NAME-MISSING"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await expectScrollContainersNamed(page, 3);
    },
  );
});

describe("scrollable variant", () => {
  test("[TB-S01] The table is named by its caption", async ({
    page,
    openTable,
  }) => {
    await openTable("scrollable");
    await expectTablesNamedByCaptions(page, 1);
  });

  test("[TB-S02] Each data cell has a column header and a row header", async ({
    page,
    openTable,
  }) => {
    await openTable("scrollable");
    await expectEveryCellHeaded(page, 1);
  });

  /**
   * Scenario: read the role and name of the focusable scroll container.
   * Expected: the container has a role and a name.
   */
  test(
    "[TB-S06] The focusable scroll container has a role and a name",
    { tags: ["TB-SCROLL-CONTAINER-NAME-MISSING"] },
    async ({ page, openTable }) => {
      await openTable("scrollable");
      await expectScrollContainersNamed(page, 1);
    },
  );
});

describe("stacked variant", () => {
  test("[TB-S07] Each stacked cell name starts with its column label", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked");
    await expectStackedCellsLabeled(page, 8);
  });
});

describe("stacked-header variant", () => {
  test("[TB-S07] Each stacked cell name starts with its column label", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked-header");
    await expectStackedCellsLabeled(page, 8);
  });
});

describe("consumer stacked page example", () => {
  test("[TB-S07] Each stacked cell name starts with its column label at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-page");
    await expectStackedCellsLabeled(page, 8);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: give the default table an aria-label that differs from its
   * caption.
   * Expected: the caption name check rejects the table's name.
   */
  test(
    "[TB-S01] A table named apart from its caption fails the caption name check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("default");
      await tables(page).evaluate((table) =>
        table.setAttribute("aria-label", "Documents"),
      );
      await expect(expectTablesNamedByCaptions(page, 1)).rejects.toThrow(
        "Table 1 role and name",
      );
    },
  );

  /**
   * Scenario: replace the first body row's row header with a data cell.
   * Expected: the header check rejects the row without a row header.
   */
  test(
    "[TB-S02] A row without a row header fails the header check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("default");
      await tables(page)
        .locator("tbody tr:first-child > th")
        .evaluate((header) => {
          const cell = document.createElement("td");
          cell.append(...header.childNodes);
          header.replaceWith(cell);
        });
      await expect(expectEveryCellHeaded(page, 1)).rejects.toThrow(
        "Table 1 row 1 row headers",
      );
    },
  );

  /**
   * Scenario: remove the title from the types table's Month sort button, its
   * only name source.
   * Expected: the sort button name check rejects the unnamed button.
   */
  test(
    "[TB-S03] A sort button without a title fails the sort button name check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await sortButtonFor(typesTable(page), "Month").evaluate((button) =>
        button.removeAttribute("title"),
      );
      await expect(expectSortButtonsNamed(page, 21)).rejects.toThrow(
        'The "Month" sort button name must include "Month"',
      );
    },
  );

  /**
   * Scenario: a script puts aria-sort back on the types table's Alphabetical
   * header whenever another column sorts.
   * Expected: the sort state check rejects the stale aria-sort.
   */
  test(
    "[TB-S04] A header that keeps aria-sort after another column sorts fails the sort state check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await typesTable(page).evaluate((table) => {
        const [alphabetical] = table.querySelectorAll("th[data-sortable]");
        new window.MutationObserver(() => {
          if (!alphabetical.hasAttribute("aria-sort"))
            alphabetical.setAttribute("aria-sort", "ascending");
        }).observe(table, { attributes: true, subtree: true });
      });
      await expect(expectClicksSortEachColumn(page)).rejects.toThrow(
        "Sort states sorted by Month",
      );
    },
  );

  /**
   * Scenario: give the types table's Month header an aria-label that does not
   * start with its visible text.
   * Expected: the header name check rejects the Month header.
   */
  test(
    "[TB-S05] A column header named apart from its text fails the header name check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await sortButtonFor(typesTable(page), "Month")
        .locator("xpath=..")
        .evaluate((header) => header.setAttribute("aria-label", "Sortable"));
      await expect(expectHeaderNamesStartWithText(page)).rejects.toThrow(
        'The "Month" column header name must start with "Month"',
      );
    },
  );

  /**
   * Scenario: hide the stacked table's generated column labels.
   * Expected: the stacked label check rejects the first cell's name.
   */
  test(
    "[TB-S07] A stacked cell without its generated label fails the stacked label check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("stacked");
      await page.addStyleTag({
        content: ".usa-table--stacked td::before { content: none !important; }",
      });
      await expect(expectStackedCellsLabeled(page, 8)).rejects.toThrow(
        'Cell 1 name must start with its column label "Description"',
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: give the scrollable table's container a region role and an
   * aria-label naming its table.
   * Expected: the container name check accepts the named region.
   */
  test(
    "[TB-S06] A scroll container named as a region passes the container name check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("scrollable");
      await scrollContainers(page).evaluate((container) => {
        container.setAttribute("role", "region");
        container.setAttribute("aria-label", "Scrollable table");
      });
      await expectScrollContainersNamed(page, 1);
    },
  );
});
