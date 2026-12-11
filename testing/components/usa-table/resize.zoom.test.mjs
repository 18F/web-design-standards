import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-table/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { expectLabelsFit } from "#support/layout.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectKeySortsAscending,
  stackedCellCount,
  stackedHeaderLabelCount,
} from "#components/usa-table/assertions.mjs";
import {
  expectHeaderTextClearOfButtons,
  expectStackedTableFits,
  expectTableFits,
  expectTablesScrollInsideContainers,
} from "#components/usa-table/fit.mjs";
import {
  expectActualZoom,
  openZoomedTable,
} from "#components/usa-table/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh Chromium tab at each factor in turn, checks the
 * zoom took effect, runs `check` on the page and prefixes any failure with
 * the factor.
 */
async function atEachZoom(variant, factors, check) {
  for (const factor of factors) {
    const browser = await openZoomedTable(server.url, { variant, factor });
    try {
      await expectActualZoom(browser, factor);
      await check(browser.page);
    } catch (error) {
      error.message = `${factor * 100}%: ${error.message}`;
      throw error;
    } finally {
      await browser.close();
    }
  }
}

/**
 * Each table scrolls inside its container with no page scrolling, header text
 * clears every sort button, and Enter on the types table's Month button sorts
 * its rows with focus kept and the header text still clear.
 */
async function expectSortingUsable(page) {
  await expectTablesScrollInsideContainers(page, 3);
  await expectHeaderTextClearOfButtons(page);
  await expectKeySortsAscending(page, "Enter", "Month");
  await fontsSettled(page);
  await expectHeaderTextClearOfButtons(page);
}

/**
 * Scenario: fresh-profile Chromium tab zoom at each factor from 125% to 200%.
 * Expected: the three captions are painted and unclipped with every table at
 * its start, each table scrolls inside its container with no page scrolling,
 * header text clears every sort button and Enter still sorts.
 */
async function expectSortableUsableUpToDoubleZoom(page) {
  await expectLabelsFit(page, {
    selector: "#table-example caption",
    noun: "Table",
    count: 3,
  });
  await expectSortingUsable(page);
}

describe("default variant", () => {
  test("[TB-Z01] The caption, headers and cells fit from 125% to 200% zoom", async () => {
    await atEachZoom("default", resizeFactors, (page) =>
      expectTableFits(page, 16),
    );
  });
});

describe("sortable variant", () => {
  test("[TB-Z01] Tables scroll in their containers and Enter sorts from 125% to 200% zoom", async () => {
    await atEachZoom(
      "sortable",
      resizeFactors,
      expectSortableUsableUpToDoubleZoom,
    );
  });

  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: each table scrolls inside its container with no page scrolling,
   * header text clears every sort button and Enter still sorts.
   */
  test("[TB-Z02] Tables scroll in their containers and Enter sorts at 400% zoom", async () => {
    await atEachZoom("sortable", [4], expectSortingUsable);
  });
});

describe("consumer stacked page example", () => {
  /**
   * Scenario: fresh-profile Chromium tab zoom at 400%, a 320px viewport.
   * Expected: every cell sits below the one before it at the table's full
   * width, and each cell and its column label fit inside the viewport.
   */
  test("[TB-Z02] Stacked cells and their labels fit in one column at 400% zoom", async () => {
    await atEachZoom("stacked-page", [4], (page) =>
      expectStackedTableFits(page, {
        cells: stackedCellCount,
        labels: stackedCellCount,
      }),
    );
  });

  /**
   * Scenario: at 400% zoom, keep each cell's text on one line.
   * Expected: the reflow check rejects the description clipped at the page edge.
   */
  test(
    "[TB-Z02] A cell whose text does not wrap at 400% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await expect(
        atEachZoom("stacked-page", [4], async (page) => {
          await page.addStyleTag({
            content: ".usa-table td { white-space: nowrap !important; }",
          });
          await expectStackedTableFits(page, {
            cells: stackedCellCount,
            labels: stackedCellCount,
          });
        }),
      ).rejects.toThrow(/400%: Text is clipped by BODY: Statement adopted/);
    },
  );
});

describe("consumer stacked header page example", () => {
  test("[TB-Z02] Stacked cells and their labels fit in one column at 400% zoom", async () => {
    await atEachZoom("stacked-header-page", [4], (page) =>
      expectStackedTableFits(page, {
        cells: stackedCellCount,
        labels: stackedHeaderLabelCount,
      }),
    );
  });
});
