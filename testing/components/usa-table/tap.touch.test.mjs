import { describe, expect, test } from "vitest";
import { recordTouches, useDeviceBrowser } from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-table/fixture.mjs";
import {
  expectSortedBy,
  rowOrder,
  sortButtonFor,
  sortStates,
  tables,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/** The row order and sort states of every table except the types table. */
async function otherTableStates(page) {
  const states = [];
  for (const index of [0, 2]) {
    const table = tables(page).nth(index);
    states.push({
      rows: await rowOrder(table),
      sorts: await sortStates(table),
    });
  }
  return states;
}

/**
 * Scenario: trusted single-finger taps on the types table's Month sort
 * button, then its Count sort button, then Count again.
 * Expected: each tap sorts the types table by its own column, ascending, then
 * descending on the second tap, and the other two tables stay as they were.
 */
async function expectTapsSort(page) {
  const touches = await recordTouches(page, {
    within: ".usa-table__header__button",
    describe: (element) => element.closest("th").textContent.trim(),
  });
  const others = await otherTableStates(page);
  const taps = [
    ["Month", "ascending"],
    ["Count", "ascending"],
    ["Count", "descending"],
  ];
  for (const [column, direction] of taps) {
    await sortButtonFor(typesTable(page), column).tap();
    await expectSortedBy(typesTable(page), column, direction);
  }
  expect(await otherTableStates(page), "Other table states").toEqual(others);
  expect(await touches.events(), "Touch starts").toMatchObject(
    taps.map(([column]) => ({
      type: "touchstart",
      count: 1,
      trusted: true,
      target: column,
    })),
  );
}

describe("sortable variant", () => {
  test("[TB-T01] A single-finger tap sorts only its own column", async () => {
    await withDevicePage("sortable", expectTapsSort);
  });
});
