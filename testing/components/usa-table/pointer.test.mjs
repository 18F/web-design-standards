import { describe } from "vitest";
import { test, expect } from "#components/usa-table/browser.mjs";
import { pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  ascendingRows,
  example,
  expectSortedBy,
  rowOrder,
  sortButtonFor,
  sortButtons,
  sortStates,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/** The types table's row order and sort states. */
const typesState = async (page) => ({
  rows: await rowOrder(typesTable(page)),
  sorts: await sortStates(typesTable(page)),
});

/**
 * Scenario: for each types table column with a known sort order, press the
 * mouse on its sort button, move to the page corner and release; then press
 * and release on the button.
 * Expected: neither the press nor the cancelled release changes the table; a
 * release on the button sorts the rows ascending by that column.
 */
async function expectPressCancels(page) {
  for (const column of Object.keys(ascendingRows)) {
    const button = sortButtonFor(typesTable(page), column);
    await button.scrollIntoViewIfNeeded();
    const before = await typesState(page);
    const pending = async () =>
      expect(
        await typesState(page),
        `Pressing "${column}" must not sort the table`,
      ).toEqual(before);
    await pressAndRelease(page, button, true, pending);
    expect(
      await typesState(page),
      `Releasing off "${column}" must not sort the table`,
    ).toEqual(before);
    await pressAndRelease(page, button, false, pending);
    await expectSortedBy(typesTable(page), column, "ascending");
  }
}

/**
 * Scenario: measure every sort button of the three sortable tables and
 * hit-test its center and area.
 * Expected: the pointer reaches each button at its center, and each holds an
 * uncovered 24 by 24px square.
 */
async function expectSortButtonsLargeEnough(page) {
  const targets = await expectTargetSizeMinimum(sortButtons(example(page)), {
    spacing: false,
  });
  expect(targets, "Targets").toHaveLength(21);
}

describe("sortable variant", () => {
  test("[TB-P01] A sort button sorts only when the mouse is released on it", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectPressCancels(page);
  });

  test("[TB-P02] Each sort button is at least 24px or spaced apart", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectSortButtonsLargeEnough(page);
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
   * Scenario: make the types table's sort buttons activate on mousedown, then
   * run the cancellation check.
   * Expected: the check rejects the press that sorts the Alphabetical column.
   */
  test("[TB-P01] A sort button that sorts on mouse down fails the pointer cancellation check", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await typesTable(page).evaluate((table) =>
      table.addEventListener("mousedown", (event) =>
        event.target.closest(".usa-table__header__button")?.click(),
      ),
    );
    await expect(expectPressCancels(page)).rejects.toThrow(
      'Pressing "Alphabetical" must not sort the table',
    );
  });

  /**
   * Scenario: shrink every sort button and its icon to 16px square, then run
   * the target size check.
   * Expected: the check rejects the buttons, which hold no 24px square.
   */
  test("[TB-P02] A 16px sort button fails the target size check", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await page.addStyleTag({
      content:
        ".usa-table__header__button, .usa-table__header__button svg { width: 16px !important; height: 16px !important; }",
    });
    await expect(expectSortButtonsLargeEnough(page)).rejects.toThrow(
      /button\.usa-table__header__button "" \(16\.0x16\.0 CSS px .*\) holds no uncovered 24x24 square/,
    );
  });
});
