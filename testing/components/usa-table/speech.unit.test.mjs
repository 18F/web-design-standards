import { describe, expect, test } from "vitest";
import { statesColumns } from "#components/usa-table/assertions.mjs";
import {
  announcesTable,
  awaitsInteraction,
  expectSortButtonSpeech,
  speaksCellWithHeader,
  speechUntilCell,
  spokenSortAnnouncements,
} from "#components/usa-table/speech.mjs";

const expectNameButton = (phrase) =>
  expectSortButtonSpeech([phrase], "Name", statesColumns);

const caption = "Recently admitted US states (sortable table example)";
const announcement = (column, order) =>
  `The table named "${caption}" is now sorted by ${column} in ${order} order.`;
const nameAscending = {
  caption: "recently admitted us states sortable table example",
  column: "name",
  order: "ascending",
};

const cell =
  "Statement adopted by the Continental Congress declaring independence from the British Empire.";
const cells = ["Document title", "Description", "Year", cell];

/**
 * Negative controls for the native speech parsers. Each test names the first
 * native check that relies on the parser behavior it pins down.
 *
 * Scenario: feed hand-written NVDA and VoiceOver phrases for a focused sort
 * button to the column name and role parser.
 * Expected: phrasings that name the column and a plain button role pass;
 * speech with a missing name or role, another button role or another
 * column's name fails.
 */
describe("announced sort button", { tags: ["control"] }, () => {
  test("[TB-N01] The NVDA sort button phrase passes the sort button announcement check", () => {
    expectNameButton(
      "Recently admitted US states (sortable table example)  table  with 7 rows and 7 columns  row 1  column 1  Name, sortable column, currently unsorted  Click to sort by Name in ascending order.  button",
    );
  });

  test("[TB-N01] The VoiceOver sort button phrase passes the sort button announcement check", () => {
    expectNameButton("Click to sort by Name in ascending order., button");
  });

  test("[TB-N01] Empty speech fails the sort button announcement check", () => {
    expect(() => expectSortButtonSpeech([], "Name", statesColumns)).toThrow(
      "Speech must not be empty",
    );
  });

  test("[TB-N01] Blank speech fails the sort button announcement check", () => {
    expect(() =>
      expectSortButtonSpeech(["", "  "], "Name", statesColumns),
    ).toThrow("Speech must not be empty");
  });

  test("[TB-N01] Speech without the column name fails the sort button announcement check", () => {
    expect(() => expectNameButton("Click to sort, button")).toThrow(
      "Speech must name the column",
    );
  });

  test("[TB-N01] A name inside a longer word fails the sort button announcement check", () => {
    expect(() => expectNameButton("Renamed, button")).toThrow(
      "Speech must name the column",
    );
  });

  test("[TB-N01] Speech without a button role fails the sort button announcement check", () => {
    expect(() =>
      expectNameButton("Name, sortable column, currently unsorted"),
    ).toThrow("Speech must give a button role");
  });

  test("[TB-N01] A toggle button role fails the sort button announcement check", () => {
    expect(() => expectNameButton("Name, toggle button")).toThrow(
      "Speech must not give another button role",
    );
  });

  test("[TB-N01] Speech that also names another column fails the sort button announcement check", () => {
    expect(() =>
      expectNameButton("Name, button, Order admitted to union, button"),
    ).toThrow(/Other columns named/);
  });
});

/**
 * Scenario: feed phrases spoken after Enter or Space sorts a column to the
 * sort announcement parser.
 * Expected: each announcement yields its caption, column and order in the
 * order spoken; speech without the announcement's words yields nothing.
 */
describe("announced sort", { tags: ["control"] }, () => {
  test("[TB-N02] The live region announcement passes the sort announcement check", () => {
    expect(
      spokenSortAnnouncements([announcement("Name", "ascending")]),
    ).toEqual([nameAscending]);
  });

  test("[TB-N02] An announcement after the button's new name passes the sort announcement check", () => {
    expect(
      spokenSortAnnouncements([
        "Click to sort by Name in descending order., button",
        announcement("Name", "ascending"),
      ]),
    ).toEqual([nameAscending]);
  });

  test("[TB-N02] The button's new name alone fails the sort announcement check", () => {
    expect(
      spokenSortAnnouncements([
        "Click to sort by Name in descending order., button",
      ]),
    ).toEqual([]);
  });

  test("[TB-N02] Empty speech fails the sort announcement check", () => {
    expect(spokenSortAnnouncements([])).toEqual([]);
  });

  test("[TB-N02] The opposite order fails the sort announcement check", () => {
    expect(
      spokenSortAnnouncements([announcement("Name", "descending")]),
    ).not.toEqual([nameAscending]);
  });

  test("[TB-N02] Speech with two announcements passes the sort announcement check", () => {
    expect(
      spokenSortAnnouncements([
        announcement("Name", "ascending"),
        announcement("Order admitted to union", "descending"),
      ]),
    ).toEqual([
      nameAscending,
      {
        caption: nameAscending.caption,
        column: "order admitted to union",
        order: "descending",
      },
    ]);
  });
});

/**
 * Scenario: feed cursor steps through the default table to the table, cell,
 * header and table entry parsers.
 * Expected: the caption with a table role, the step that reads the cell and
 * that step's column header are found; a role word from the caption or the
 * fixture text, a missing cell or a header only in the cell text is not. Only
 * a step that announces the table before any cell asks the cursor to enter
 * it.
 */
describe("cursor reading of a data cell", { tags: ["control"] }, () => {
  const steps = [
    ["Bordered table, table, 5 rows, 3 columns"],
    ["Document title, column header"],
    ["Description, column header"],
    ["Year, column header"],
    ["Declaration of Independence, row header"],
    [`Description, ${cell}`],
  ];

  test("[TB-N03] A walk to the cell passes the cell reading check", () => {
    const reading = speechUntilCell(steps, cell);
    expect(reading.reached).toBe(true);
    expect(reading.cellStep).toEqual(steps[5]);
    expect(announcesTable(reading.phrases, "Bordered table")).toBe(true);
    expect(speaksCellWithHeader(reading.cellStep, cell, "Description")).toBe(
      true,
    );
  });

  test("[TB-N03] The NVDA table phrase passes the table announcement check", () => {
    expect(
      announcesTable(
        ["Bordered table  table with 5 rows and 3 columns"],
        "Bordered table",
      ),
    ).toBe(true);
  });

  test("[TB-N03] A caption without a table role fails the table announcement check", () => {
    expect(announcesTable(["Bordered table"], "Bordered table")).toBe(false);
  });

  test("[TB-N03] The table role from the fixture heading fails the table announcement check", () => {
    expect(
      announcesTable(
        ["Table test, heading level 1, Bordered table"],
        "Bordered table",
      ),
    ).toBe(false);
  });

  test("[TB-N03] A walk that never reads the cell fails the cell reading check", () => {
    expect(speechUntilCell(steps.slice(0, 5), cell)).toMatchObject({
      reached: false,
      cellStep: [],
    });
  });

  test("[TB-N03] A cell read without its column header fails the cell reading check", () => {
    expect(speaksCellWithHeader([cell], cell, "Description")).toBe(false);
  });

  test("[TB-N03] A column header only inside the cell text fails the cell reading check", () => {
    expect(speaksCellWithHeader([cell], cell, "Congress")).toBe(false);
  });

  test("[TB-N03] A table announcement passes the table entry check", () => {
    expect(awaitsInteraction(steps.slice(0, 1), "Bordered table", cells)).toBe(
      true,
    );
  });

  test("[TB-N03] A step that reads a cell fails the table entry check", () => {
    expect(awaitsInteraction(steps.slice(0, 2), "Bordered table", cells)).toBe(
      false,
    );
  });

  test("[TB-N03] The fixture's sentinel text fails the table entry check", () => {
    expect(
      awaitsInteraction([["Before tables"]], "Bordered table", cells),
    ).toBe(false);
  });

  test("[TB-N03] The caption alone fails the table entry check", () => {
    expect(
      awaitsInteraction([["Bordered table"]], "Bordered table", cells),
    ).toBe(false);
  });
});
