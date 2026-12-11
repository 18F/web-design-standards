import { describe } from "vitest";
import { test, expect } from "#components/usa-table/browser.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectKeySortsAscending,
  stackedCellCount,
  stackedHeaderLabelCount,
} from "#components/usa-table/assertions.mjs";
import {
  expectHeaderTextClearOfButtons,
  expectSortableHeadersFit,
  expectStackedTableFits,
  expectTableFits,
  expectTablesScrollInsideContainers,
} from "#components/usa-table/fit.mjs";

/**
 * Scenario: at 320px, inspect the stacked table.
 * Expected: every cell sits below the one before it at the table's full
 * width, and each cell and its generated column label fit inside the cell and
 * the viewport with no horizontal scrolling.
 */
async function expectStackedTableReflows(page, labels) {
  await expectStackedTableFits(page, { cells: stackedCellCount, labels });
}

/**
 * Scenario: at 320px, apply text spacing to the stacked table.
 * Expected: the cells still stack at the table's full width, and each cell
 * and its generated column label stay unclipped inside the cell and the
 * viewport.
 */
async function expectTextSpacingKeepsStackedTableReadable(page, labels) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectStackedTableFits(page, { cells: stackedCellCount, labels });
}

/**
 * Scenario: apply the criterion's line, paragraph, letter and word spacing to
 * the default table.
 * Expected: the caption, headers and cells are painted, unclipped, clear of
 * each other and inside the viewport.
 */
async function expectTextSpacingKeepsTableReadable(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectTableFits(page, 16);
}

/**
 * Scenario: apply text spacing to the sortable tables, then Tab to the types
 * table's Month button and press Enter.
 * Expected: captions and header text are unclipped and clear of every sort
 * button, and Enter still sorts the rows by month with focus kept on the
 * button, the headers still clear of their buttons.
 */
async function expectTextSpacingKeepsSortingUsable(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectSortableHeadersFit(page);
  await expectKeySortsAscending(page, "Enter", "Month");
  await fontsSettled(page);
  // Tabbing scrolled the containers, so only the button clearance still
  // applies.
  await expectHeaderTextClearOfButtons(page);
}

describe("default variant", () => {
  test("[TB-R02] Text spacing keeps the caption, headers and cells readable", async ({
    page,
    openTable,
  }) => {
    await openTable("default");
    await expectTextSpacingKeepsTableReadable(page);
  });
});

describe("sortable variant", () => {
  test("[TB-R02] Text spacing keeps header text clear of the sort buttons and sorting usable", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectTextSpacingKeepsSortingUsable(page);
  });

  test("[TB-R03] Each table scrolls inside its container and the page does not at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("sortable");
    await expectTablesScrollInsideContainers(page, 3);
    await expectHeaderTextClearOfButtons(page);
  });

  /**
   * Scenario: remove the right padding that keeps each sortable header's text
   * beside its sort button, then apply text spacing.
   * Expected: the header spacing check rejects header text under a sort button.
   */
  test(
    "[TB-R02] Header text running under its sort button fails the header spacing check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await page.addStyleTag({
        content:
          ".usa-table th[data-sortable] { padding-right: 0.5rem !important; }",
      });
      await expect(expectTextSpacingKeepsSortingUsable(page)).rejects.toThrow(
        /must not overlap its sort button/,
      );
    },
  );
});

describe("scrollable variant", () => {
  test("[TB-R03] The table scrolls inside its container and the page does not at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("scrollable");
    await expectTablesScrollInsideContainers(page, 1);
  });

  /**
   * Scenario: at 320px, let the scroll container show its whole table.
   * Expected: the container scroll check rejects the container that ends
   * outside the viewport.
   */
  test(
    "[TB-R03] A container that grows with its table fails the container scroll check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await page.setViewportSize(narrowViewport);
      await openTable("scrollable");
      await page.addStyleTag({
        content:
          ".usa-table-container--scrollable { width: max-content !important; }",
      });
      await expect(expectTablesScrollInsideContainers(page, 1)).rejects.toThrow(
        /Scroll container 1 spans \d+ to \d+px of 320px/,
      );
    },
  );
});

describe("consumer stacked page example", () => {
  test("[TB-R01] Stacked cells and their labels fit in one column at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-page");
    await expectStackedTableReflows(page, stackedCellCount);
  });

  test("[TB-R02] Text spacing keeps stacked cells and their labels readable at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-page");
    await expectTextSpacingKeepsStackedTableReadable(page, stackedCellCount);
  });

  /**
   * Scenario: at 320px, keep each cell's text on one line.
   * Expected: the reflow check rejects the description clipped at the page
   * edge.
   */
  test(
    "[TB-R01] A cell whose text does not wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await page.setViewportSize(narrowViewport);
      await openTable("stacked-page");
      await page.addStyleTag({
        content: ".usa-table td { white-space: nowrap !important; }",
      });
      await expect(
        expectStackedTableReflows(page, stackedCellCount),
      ).rejects.toThrow(/Text is clipped by BODY: Statement adopted/);
    },
  );

  /**
   * Scenario: at 320px, lay the body cells out as table columns again.
   * Expected: the reflow check rejects cells narrower than the table.
   */
  test(
    "[TB-R01] A table that keeps its columns fails the reflow check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await page.setViewportSize(narrowViewport);
      await openTable("stacked-page");
      await page.addStyleTag({
        content:
          ".usa-table :is(th, td) { display: table-cell !important; width: auto !important; }",
      });
      await expect(
        expectStackedTableReflows(page, stackedCellCount),
      ).rejects.toThrow(/Cell 1 spans \d+ to \d+px, not the table's/);
    },
  );

  /**
   * Scenario: at 320px, cap each cell at 1.5rem with its overflow hidden, then
   * apply text spacing.
   * Expected: the text spacing check rejects the clipped cell text.
   */
  test(
    "[TB-R02] A cell clipped under text spacing fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await page.setViewportSize(narrowViewport);
      await openTable("stacked-page");
      await page.addStyleTag({
        content:
          ".usa-table td { max-height: 1.5rem !important; overflow: hidden !important; }",
      });
      await expect(
        expectTextSpacingKeepsStackedTableReadable(page, stackedCellCount),
      ).rejects.toThrow(/Text is clipped by TD/);
    },
  );
});

describe("consumer stacked header page example", () => {
  test("[TB-R01] Stacked cells and their labels fit in one column at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-header-page");
    await expectStackedTableReflows(page, stackedHeaderLabelCount);
  });

  test("[TB-R02] Text spacing keeps stacked cells and their labels readable at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-header-page");
    await expectTextSpacingKeepsStackedTableReadable(
      page,
      stackedHeaderLabelCount,
    );
  });
});
