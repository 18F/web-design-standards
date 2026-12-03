import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-table/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { readUntil } from "#support/native/cursor-walk.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { normalize } from "#support/native/speech.mjs";
import {
  sortableCaptions,
  statesColumns,
} from "#components/usa-table/assertions.mjs";
import {
  announcesTable,
  awaitsInteraction,
  expectSortButtonSpeech,
  speaksCellWithHeader,
  speechUntilCell,
  spokenSortAnnouncements,
} from "#components/usa-table/speech.mjs";

/** The default story's caption, column headers and first row. */
const bordered = {
  caption: "Bordered table",
  headers: ["Document title", "Description", "Year"],
  rowHeader: "Declaration of Independence",
  cell: "Statement adopted by the Continental Congress declaring independence from the British Empire.",
  column: "Description",
};

/**
 * Screen reader cursor steps from the before-control to the first data cell
 * of the default story: the table, its caption, three column headers and the
 * row header, with room for entering the table and a blank step.
 */
const maximumSteps = 12;

const { reader, open: openVariant } = useNativeReader(startFixtureServer, {
  sentinelId: "before-table",
});

// Serialized into the browser: no references outside the function.
const sortState = () => {
  const active = document.activeElement;
  const header = active.closest("th");
  const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
  let focused = active.id || active.tagName.toLowerCase();
  if (active.matches(".usa-table__header__button"))
    focused = `sort ${text(header)}`;
  if (active.matches(".usa-table-container--scrollable"))
    focused = `container ${text(active.querySelector("caption"))}`;
  return {
    documentFocused: document.hasFocus(),
    focused,
    sort: header?.getAttribute("aria-sort") ?? null,
    firstRow: text(
      active.closest("table")?.querySelector("tbody th") ?? active,
    ),
  };
};

/**
 * Presses Tab from the before-control until focus reaches the first table's
 * sort button for `column`: the first Tab reaches the scroll container, each
 * later Tab the next sort button. Expects that sequence and returns the last
 * press's speech.
 */
async function tabToSortButton(column) {
  const parts = [
    `container ${sortableCaptions[0]}`,
    ...statesColumns
      .slice(0, statesColumns.indexOf(column) + 1)
      .map((name) => `sort ${name}`),
  ];
  const trace = [];
  let speech = [];
  for (const part of parts) {
    speech = await reader.press("Tab");
    trace.push((await reader.evaluate(sortState)).focused);
    if (trace.at(-1) !== part) break;
  }
  await expectAfter(
    reader,
    speech,
    `focus on the "${column}" sort button`,
    () => expect(trace, "Focused parts").toEqual(parts),
  );
  return speech;
}

/**
 * Press `key` on the focused sort button and prove it activated exactly that
 * button with one trusted click. NVDA browse mode does not pass Enter or
 * Space through as keys: it runs the button's default action, which the
 * browser delivers as a trusted click. A native button in Safari with
 * VoiceOver also turns Enter or Space into a trusted click, so one probe fits
 * both readers. USWDS writes the announcement synchronously in the click
 * handler, so it falls inside the key's own capture, which ends once speech
 * has been quiet for about a second. Observes activation without handling or
 * cancelling it.
 */
async function pressObservedActivation(key, column) {
  await reader.evaluate(() => {
    window.sortClicks = [];
    document.addEventListener(
      "click",
      (event) => {
        const button = event.target.closest(".usa-table__header__button");
        if (button)
          window.sortClicks.push({
            column: button
              .closest("th")
              .textContent.replace(/\s+/g, " ")
              .trim(),
            trusted: event.isTrusted,
          });
      },
      { capture: true },
    );
  });
  const speech = await reader.press(key);
  expect(await reader.evaluate(() => window.sortClicks), "Clicks").toEqual([
    { column, trusted: true },
  ]);
  return speech;
}

/**
 * Scenario: Tab from the before-control past the first scroll container to
 * the first sort button, in the Name column.
 * Expected: the reader names the Name column, names no other column and
 * speaks a button role, and that button holds focus.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/
 */
async function expectTabAnnouncesSortButton() {
  const speech = await tabToSortButton("Name");
  await expectAfter(
    reader,
    speech,
    'the reader to name the "Name" column and a button role',
    () => expectSortButtonSpeech(speech, "Name", statesColumns),
  );
}

/**
 * Scenario: Tab to the first table's sort button for `column`, then press
 * `key`.
 * Expected: the key activates that button with one trusted click, the
 * column's header takes the `order` sort state, the row `firstRow` moves to
 * the top, focus stays on the button and the reader speaks one announcement
 * naming the table's caption, the column and the new order.
 */
async function expectKeyAnnouncesSort(key, column, order, firstRow) {
  await tabToSortButton(column);
  const speech = await pressObservedActivation(key, column);
  const state = await reader.evaluate(sortState);
  expect(state, "Sort state").toMatchObject({
    documentFocused: true,
    focused: `sort ${column}`,
    sort: order,
    firstRow,
  });
  await expectAfter(
    reader,
    speech,
    `the reader to announce the sort by "${column}" in ${order} order`,
    () =>
      expect(spokenSortAnnouncements(speech), "Sort announcements").toEqual([
        {
          caption: normalize(sortableCaptions[0]),
          column: normalize(column),
          order,
        },
      ]),
  );
}

/**
 * Moves the screen reader cursor from the before-control until a step reads
 * the default story's first data cell, or `maximumSteps` pass, entering a
 * VoiceOver table group once when it stops on one. Tables are not focusable,
 * so only the screen reader's own cursor reaches their cells.
 */
function readToCell() {
  const cells = [...bordered.headers, bordered.rowHeader, bordered.cell];
  return readUntil(reader, (steps) => speechUntilCell(steps, bordered.cell), {
    limit: maximumSteps,
    awaits: (steps) => awaitsInteraction(steps, bordered.caption, cells),
  });
}

/**
 * Scenario: the screen reader cursor moves from the before-control into the
 * default table to its first data cell, in the Description column.
 * Expected: the reader names the table by its caption with a table role
 * before or at that cell, and the step that reads the cell also speaks its
 * Description column header.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/table/
 */
async function expectCursorReadsCellWithHeader() {
  const reading = await readToCell();
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader cursor to read "${bordered.caption}" and a cell with its "${bordered.column}" header`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read the first data cell. ${steps}`,
      ).toBe(true);
      expect(
        announcesTable(reading.phrases, bordered.caption),
        `The screen reader must name the table by its caption. ${steps}`,
      ).toBe(true);
      expect(
        speaksCellWithHeader(reading.cellStep, bordered.cell, bordered.column),
        `The screen reader must speak the cell with its column header. ${steps}`,
      ).toBe(true);
    },
  );
}

describe("sortable variant", () => {
  test("[TB-N01] Tab to a sort button announces its column name and a button role", async () => {
    await openVariant("sortable");
    await expectTabAnnouncesSortButton();
  });

  test("[TB-N02] Enter on an unsorted column's button announces the ascending sort", async () => {
    await openVariant("sortable");
    await expectKeyAnnouncesSort("Enter", "Name", "ascending", "Alaska");
  });

  test("[TB-N02] Space on the sorted column's button announces the descending sort", async () => {
    await openVariant("sortable");
    await expectKeyAnnouncesSort(
      "Space",
      "Order admitted to union",
      "descending",
      "Hawaii",
    );
  });
});

describe("default variant", () => {
  test("[TB-N03] The screen reader cursor reads the caption and a data cell with its column header", async () => {
    await openVariant("default");
    await expectCursorReadsCellWithHeader();
  });
});
