import { expect } from "vitest";
import { normalize, phrase, removePhrases } from "#support/native/speech.mjs";

const buttonRole = /\bbutton\b/;
/** A menu, toggle or popup button is a different control from a sort button. */
const otherButtonRole =
  /\b(?:menu|toggle|pop ?up) button\b|\bbutton (?:menu|submenu)\b/;
const tableRole = /\btable\b/;
/**
 * Fixture text around the examples. The heading and sentinels contain the
 * words "table" and "tables", which are not the table role.
 */
const fixtureText = ["table test", "before tables", "after tables"];

/**
 * The speech names the sort button's column `column`, gives it a plain button
 * role and names no other column of `columns`, so the name cannot belong to a
 * neighboring button.
 */
export function expectSortButtonSpeech(phrases, column, columns) {
  const words = normalize(phrases.join(" "));
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(words.length, `Speech must not be empty. ${context}`).toBeGreaterThan(
    0,
  );
  expect(words, `Speech must name the column. ${context}`).toMatch(
    phrase(column),
  );
  const others = columns.filter((other) => other !== column);
  expect(
    others.filter((other) => phrase(other).test(words)),
    `Other columns named. ${context}`,
  ).toEqual([]);
  const rest = removePhrases(words, columns);
  expect(rest, `Speech must give a button role. ${context}`).toMatch(
    buttonRole,
  );
  expect(
    rest,
    `Speech must not give another button role. ${context}`,
  ).not.toMatch(otherButtonRole);
}

/**
 * Every sort announcement from packages/usa-table's live region, in the order
 * spoken: `The table named "<caption>" is now sorted by <column> in <order>
 * order.`, as normalized words.
 */
const sortAnnouncement =
  /\bthe table named (.+?) is now sorted by (.+?) in (ascending|descending) order\b/g;

export const spokenSortAnnouncements = (phrases) =>
  [...normalize(phrases.join(" ")).matchAll(sortAnnouncement)].map(
    ([, caption, column, order]) => ({ caption, column, order }),
  );

/**
 * The speech of the cursor steps up to and including the first step that
 * reads the cell text `cell`, and that step alone. Each step is the phrase
 * log of exactly one screen reader cursor action.
 */
export function speechUntilCell(steps, cell) {
  const target = phrase(cell);
  const index = steps.findIndex((step) =>
    target.test(normalize(step.join(" "))),
  );
  return index === -1
    ? { reached: false, phrases: steps.flat(), cellStep: [] }
    : {
        reached: true,
        phrases: steps.slice(0, index + 1).flat(),
        cellStep: steps[index],
      };
}

/**
 * VoiceOver presents a table as an item the cursor must enter. The last step
 * announced the table role but read no cell of `cells`.
 */
export function awaitsInteraction(steps, caption, cells) {
  const words = normalize((steps.at(-1) ?? []).join(" "));
  if (cells.some((cell) => phrase(cell).test(words))) return false;
  return tableRole.test(removePhrases(words, [...fixtureText, caption]));
}

/**
 * Whether speech names the table by its caption and speaks the table role,
 * as NVDA ("table with 5 rows and 3 columns") and VoiceOver ("table 5 rows 3
 * columns") do. The role word never comes from the caption or the fixture
 * text.
 */
export function announcesTable(phrases, caption) {
  const words = removePhrases(normalize(phrases.join(" ")), fixtureText);
  return (
    phrase(caption).test(words) &&
    tableRole.test(removePhrases(words, [caption]))
  );
}

/**
 * Whether the step that reads the cell `cell` also speaks its column header
 * `header`. The header never comes from the cell's own text.
 */
export const speaksCellWithHeader = (step, cell, header) => {
  const words = normalize(step.join(" "));
  return (
    phrase(cell).test(words) &&
    phrase(header).test(removePhrases(words, [cell]))
  );
};
