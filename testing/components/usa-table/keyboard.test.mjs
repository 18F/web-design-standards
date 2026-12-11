import { describe } from "vitest";
import { test, expect } from "#components/usa-table/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { isFocused } from "#support/focus.mjs";
import { settleScroll } from "#support/isolation.mjs";
import {
  expectFocusedPart,
  expectKeySortsAscending,
  expectSortedBy,
  expectTabSequence,
  scrollContainers,
  sortButtonFor,
  sortableTabStops,
  tables,
  typesTable,
} from "#components/usa-table/assertions.mjs";

/** The most arrow presses the widest scrollable table needs, doubled. */
const arrowPressLimit = 30;

/**
 * Scenario: Tab to the types table's sort button for `column`, press `key`,
 * then press it again.
 * Expected: the first press sorts the rows ascending by that column, the
 * second descending, and focus stays on the button throughout.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/
 */
async function expectKeySortsColumn(page, key, column) {
  await expectKeySortsAscending(page, key, column);
  await page.keyboard.press(key);
  await expectFocusedPart(page, `sort ${column}`);
  await expectSortedBy(typesTable(page), column, "descending");
}

/**
 * Scenario: Tab across the example from the sentinel before it.
 * Expected: focus visits each scroll container, then its table's sort
 * buttons, in source order and leaves.
 */
async function expectForwardTabOrder(page, parts) {
  await page.locator("#before-table").focus();
  await expectTabSequence(page, "Tab", [...parts, "after-table"]);
}

/**
 * Scenario: Shift+Tab across the example from the sentinel after it.
 * Expected: focus visits every stop in reverse source order and leaves.
 */
async function expectReverseTabOrder(page, parts) {
  await page.locator("#after-table").focus();
  await expectTabSequence(page, "Shift+Tab", [
    ...[...parts].reverse(),
    "before-table",
  ]);
}

/** Each scroll container's horizontal scroll position and range. */
const scrollPositions = (page) =>
  scrollContainers(page).evaluateAll((containers) =>
    containers.map((container) => ({
      left: container.scrollLeft,
      range: container.scrollWidth - container.clientWidth,
    })),
  );

/**
 * Scenario: Tab to the first scroll container and press ArrowRight until it
 * stops scrolling, then ArrowLeft once.
 * Expected: the table overflows its container, ArrowRight scrolls it to its
 * right end, so every column can be shown, and ArrowLeft scrolls back.
 */
async function expectArrowsScrollContainer(page) {
  await page.locator("#before-table").focus();
  await page.keyboard.press("Tab");
  expect(
    await isFocused(scrollContainers(page).first()),
    "The first scroll container must have focus",
  ).toBe(true);
  const [{ range }] = await scrollPositions(page);
  expect(range, "Scroll range").toBeGreaterThan(0);
  const left = async () => (await scrollPositions(page))[0].left;
  for (let press = 0; press < arrowPressLimit; press += 1) {
    const before = await left();
    if (before >= range - 1) break;
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(left, { message: "Scroll position after ArrowRight" })
      .toBeGreaterThan(before);
  }
  // Keyboard scrolling animates, and an arrow press during the animation can
  // be lost, so the scroll must end before ArrowLeft.
  expect(
    await settleScroll(page, scrollContainers(page).first()),
    "Settled scroll position",
  ).toBeGreaterThanOrEqual(range - 1);
  await page.keyboard.press("ArrowLeft");
  await expect
    .poll(left, { message: "Scroll position after ArrowLeft" })
    .toBeLessThan(range);
}

/** Every table's row order and sort states. */
const tableStates = (page) =>
  tables(page).evaluateAll((elements) =>
    elements.map((table) => ({
      rows: [...table.querySelectorAll("tbody tr > th")].map(
        (header) => header.textContent,
      ),
      sorts: [...table.querySelectorAll("th[data-sortable]")].map((header) =>
        header.getAttribute("aria-sort"),
      ),
    })),
  );

/**
 * Scenario: Tab through every scroll container and sort button without
 * pressing anything else.
 * Expected: no table sorts, focus lands where Tab sends it, and the URL,
 * document focus and window set stay the same. Call observeWindowRequests
 * before the fixture loads.
 */
async function expectFocusChangesNothing(page, parts) {
  const initial = await tableStates(page);
  await expectNoContextChange(page, async () => {
    await page.locator("#before-table").focus();
    for (const part of parts) {
      await page.keyboard.press("Tab");
      await expectFocusedPart(page, part);
      expect(
        await tableStates(page),
        `Table states with focus on ${part}`,
      ).toEqual(initial);
    }
  });
}

describe("sortable variant", () => {
  test("[TB-K01] Enter sorts a column ascending then descending and keeps focus", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectKeySortsColumn(page, "Enter", "Month");
  });

  test("[TB-K02] Space sorts a column ascending then descending and keeps focus", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectKeySortsColumn(page, "Space", "Count");
  });

  test("[TB-K03] Tab visits each scroll container and sort button in order and leaves", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectForwardTabOrder(page, sortableTabStops);
  });

  test("[TB-K04] Shift+Tab visits each stop in reverse order and leaves", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectReverseTabOrder(page, sortableTabStops);
  });

  test("[TB-K05] Arrow keys scroll the focused container across every column", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectArrowsScrollContainer(page);
  });

  test("[TB-K06] Focus alone sorts and moves nothing", async ({
    page,
    openTable,
  }) => {
    await observeWindowRequests(page);
    await openTable("sortable");
    await expectFocusChangesNothing(page, sortableTabStops);
  });

  /**
   * Scenario: the types table's Month button clicks itself the first time it
   * gains focus.
   * Expected: the change-on-focus check rejects the table states once focus
   * reaches that button.
   */
  test(
    "[TB-K06] A column that sorts on focus fails the change-on-focus check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await observeWindowRequests(page);
      await openTable("sortable");
      await sortButtonFor(typesTable(page), "Month").evaluate((button) =>
        button.addEventListener("focus", () => button.click(), { once: true }),
      );
      await expect(
        expectFocusChangesNothing(page, sortableTabStops),
      ).rejects.toThrow("Table states with focus on sort Month");
    },
  );

  /**
   * Scenario: the types table's sort buttons lose their click behavior, so a
   * key press reaches them and changes nothing.
   * Expected: the keyboard sort check rejects the unchanged row order.
   */
  test(
    "[TB-K01] A sort button that ignores the keyboard fails the keyboard sort check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("sortable");
      await typesTable(page).evaluate((table) =>
        table.addEventListener("click", (event) => event.stopPropagation(), {
          capture: true,
        }),
      );
      await expect(
        expectKeySortsColumn(page, "Enter", "Month"),
      ).rejects.toThrow("Row order sorted by Month");
    },
  );
});

describe("scrollable variant", () => {
  test("[TB-K03] Tab visits the scroll container and leaves", async ({
    page,
    openTable,
  }) => {
    await openTable("scrollable");
    await expectForwardTabOrder(page, ["container Scrollable table"]);
  });

  test("[TB-K05] Arrow keys scroll the focused container across every column", async ({
    page,
    openTable,
  }) => {
    await openTable("scrollable");
    await expectArrowsScrollContainer(page);
  });

  /**
   * Scenario: the scroll container loses its tabindex and the browser's own
   * focusable scroll area, so Tab passes over it.
   * Expected: the container scroll check rejects the focus that never reaches
   * the container.
   */
  test(
    "[TB-K05] A scroll container Tab cannot reach fails the container scroll check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("scrollable");
      await scrollContainers(page).evaluate((container) => {
        container.removeAttribute("tabindex");
        container.style.overflow = "hidden";
      });
      await expect(expectArrowsScrollContainer(page)).rejects.toThrow(
        "The first scroll container must have focus",
      );
    },
  );
});
