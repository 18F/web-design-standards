import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";

/** The shipped legend and the visible hint below it, which is aria-hidden. */
export const legend = "Date of Birth";
export const groupHintId = "memorable-date-hint";
export const groupHint =
  "Select a month. Enter 1 or 2 digits for the day and 4 digits for the year.";

/**
 * The three fields in DOM order. `hint` is the field's own visually hidden
 * hint and `instruction` the part of the visible group hint it must carry.
 * `role` is the field's ARIA role, `purpose` the autofill field name for a
 * birth date part, and `maxLength` the digits a text field accepts. `keys`
 * and `value` are a sample entry: typed keys and the resulting value.
 */
export const month = {
  id: "memorable-date-month",
  label: "Month",
  hint: "Select a month from the dropdown.",
  instruction: "Select a month",
  role: "combobox",
  purpose: "bday-month",
  keys: "dec",
  value: "12",
  text: "December",
};
export const day = {
  id: "memorable-date-day",
  label: "Day",
  hint: "Enter 1 or 2 digits for the day.",
  instruction: "Enter 1 or 2 digits for the day",
  role: "textbox",
  purpose: "bday-day",
  maxLength: 2,
  keys: "12",
  value: "12",
};
export const year = {
  id: "memorable-date-year",
  label: "Year",
  hint: "Enter 4 digits for the year.",
  instruction: "4 digits for the year",
  role: "textbox",
  purpose: "bday-year",
  maxLength: 4,
  keys: "1987",
  value: "1987",
};
export const fields = [month, day, year];
export const textFields = [day, year];

export const before = "before-memorable-date";
export const after = "after-memorable-date";

/** The value of each field, keyed by id. */
export const values = (page) =>
  page.evaluate(
    (ids) =>
      Object.fromEntries(
        ids.map((id) => [id, document.getElementById(id).value]),
      ),
    fields.map(({ id }) => id),
  );

/** Every field empty: the month on "- Select -", day and year blank. */
export const emptyValues = Object.fromEntries(fields.map(({ id }) => [id, ""]));

/** Every field holding its sample entry. */
export const filledValues = Object.fromEntries(
  fields.map(({ id, value }) => [id, value]),
);

/**
 * Tabs from the sentinel before the example to `field` with real keys, one
 * press per field up to and including it.
 */
export const tabToField = (page, field) =>
  tabTo(page, `#${field.id}`, {
    from: `#${before}`,
    limit: fields.indexOf(field) + 1,
  });

/**
 * Tabs to each field in turn and types its sample keys. The month takes the
 * letters as type-ahead on the closed select, so no popup opens.
 */
export async function fillDate(page) {
  await tabToField(page, month);
  for (const [index, field] of fields.entries()) {
    if (index > 0) await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement.id),
      "Focused field",
    ).toBe(field.id);
    await page.keyboard.type(field.keys);
  }
  expect(await values(page)).toEqual(filledValues);
}
