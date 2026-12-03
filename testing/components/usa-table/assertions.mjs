import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";

export const example = (page) => page.locator("#table-example");
export const tables = (page) => example(page).locator("table");
export const scrollContainers = (page) =>
  example(page).locator(".usa-table-container--scrollable");
export const sortButtons = (scope) =>
  scope.locator(".usa-table__header__button");

/** The stacked stories' four rows of three body cells. */
export const stackedCellCount = 12;

/**
 * The stacked header layout shows each row's first cell as a heading without
 * its generated label, leaving two labels per row.
 */
export const stackedHeaderLabelCount = 8;

/**
 * The sortable story's second table, striped, whose columns hold text, month
 * names with numeric sort values, signed decimals and ordinals, one of them
 * without a sort value.
 */
export const typesTable = (page) => tables(page).nth(1);

/** The visible header text of each column of the types table. */
export const typesColumns = [
  "Alphabetical",
  "Month",
  "Percent",
  "Count",
  "Rank (Ordinal)",
  "Rank (Cardinal)",
  "Unix Timestamp",
];

/**
 * The types table's row headers in ascending order of each column. Month
 * sorts by its data-sort-value, not its text (April would come first), Count
 * and Percent numerically with negative values, and Rank (Cardinal) mixes
 * sort values with the Hilo cell's own text, "2nd".
 */
export const ascendingRows = {
  Alphabetical: ["Bravo", "Foxtrot", "Hilo", "Tango"],
  Month: ["Hilo", "Tango", "Foxtrot", "Bravo"],
  Percent: ["Bravo", "Hilo", "Foxtrot", "Tango"],
  Count: ["Foxtrot", "Bravo", "Hilo", "Tango"],
  "Rank (Cardinal)": ["Foxtrot", "Hilo", "Tango", "Bravo"],
};

/** The sort button in the column of `table` whose header shows `column`. */
export const sortButtonFor = (table, column) =>
  table
    .locator("th[data-sortable]")
    .filter({ hasText: new RegExp(`^\\s*${RegExp.escape(column)}\\s*$`) })
    .locator(".usa-table__header__button");

/** The row header text of each body row of `table`, in shown order. */
export const rowOrder = (table) =>
  table
    .locator("tbody tr > th")
    .evaluateAll((headers) =>
      headers.map((header) => header.textContent.replace(/\s+/g, " ").trim()),
    );

/** Each sortable column's visible header text with its aria-sort value. */
export const sortStates = (table) =>
  table.locator("th[data-sortable]").evaluateAll((headers) =>
    headers.map((header) => ({
      column: header.textContent.replace(/\s+/g, " ").trim(),
      sort: header.getAttribute("aria-sort"),
    })),
  );

/**
 * The types table shows its rows in `direction` order of `column`, only that
 * column's header carries aria-sort, with `direction`, and every other
 * sortable header has none.
 */
export async function expectSortedBy(table, column, direction) {
  const ascending = ascendingRows[column];
  expect(ascending, `Known row order for ${column}`).toBeDefined();
  expect(await rowOrder(table), `Row order sorted by ${column}`).toEqual(
    direction === "ascending" ? ascending : [...ascending].reverse(),
  );
  expect(await sortStates(table), `Sort states sorted by ${column}`).toEqual(
    typesColumns.map((name) => ({
      column: name,
      sort: name === column ? direction : null,
    })),
  );
}

/**
 * A short description of the focused element: a sort button by its column,
 * a scroll container by its table's caption, anything else by its ID.
 */
const focusedPart = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
    if (element.matches(".usa-table__header__button"))
      return `sort ${text(element.closest("th"))}`;
    if (element.matches(".usa-table-container--scrollable"))
      return `container ${text(element.querySelector("caption"))}`;
    return element.id || element.tagName.toLowerCase();
  });

export async function expectFocusedPart(page, part) {
  expect(await focusedPart(page), "Focused part").toBe(part);
}

/** Presses `key` once per part and expects each part in turn to hold focus. */
export async function expectTabSequence(page, key, parts) {
  for (const part of parts) {
    await page.keyboard.press(key);
    await expectFocusedPart(page, part);
  }
}

/** The captions of the sortable story's three tables. */
export const sortableCaptions = [
  "Recently admitted US states (sortable table example)",
  "Sortable striped table with various content types",
  "Sortable borderless table with various content types",
];

/** The visible header text of each column of the sortable story's first table. */
export const statesColumns = [
  "Name",
  "Order admitted to union",
  "Date of ratification vote",
  "Date admitted to union",
  "Percent of voters in favor of ratification",
  "Votes cast in favor of ratification",
  "Estimated population at time of admission",
];

/**
 * The sortable story's Tab stops in order: each scroll container, then its
 * table's sort buttons.
 */
export const sortableTabStops = [
  `container ${sortableCaptions[0]}`,
  ...statesColumns.map((column) => `sort ${column}`),
  `container ${sortableCaptions[1]}`,
  ...typesColumns.map((column) => `sort ${column}`),
  `container ${sortableCaptions[2]}`,
  ...typesColumns.map((column) => `sort ${column}`),
];

/**
 * Tab from the sentinel before the sortable story to the types table's sort
 * button for `column` and press `key`: the rows sort ascending by that column
 * and focus stays on the button.
 */
export async function expectKeySortsAscending(page, key, column) {
  await tabTo(page, sortButtonFor(typesTable(page), column), {
    from: "#before-table",
    limit: sortableTabStops.length,
  });
  await page.keyboard.press(key);
  await expectFocusedPart(page, `sort ${column}`);
  await expectSortedBy(typesTable(page), column, "ascending");
}

/**
 * The announcement region USWDS writes to for the sortable table at `index`:
 * the element after the table, inside its scroll container.
 */
export const announcementRegion = (index) =>
  `#table-example > .usa-table-container--scrollable:nth-of-type(${index + 1}) > table + .usa-table__announcement-region`;

/** The text of each sortable table's announcement region, in table order. */
export const announcementTexts = (page) =>
  tables(page).evaluateAll((elements) =>
    elements.map((table) =>
      table.nextElementSibling.textContent.replace(/\s+/g, " ").trim(),
    ),
  );

/**
 * The announcement `text` names the sortable table at `index` by its
 * caption, the sorted column and its new order, and not the opposite order.
 */
export function expectAnnouncementNames(text, index, column, direction) {
  const caption = sortableCaptions[index];
  const opposite = direction === "ascending" ? "descending" : "ascending";
  expect(
    text.includes(caption) &&
      text.includes(column) &&
      text.includes(direction) &&
      !text.includes(opposite),
    `The announcement must name "${caption}", ${column} and ${direction} order, not "${text}"`,
  ).toBe(true);
}
