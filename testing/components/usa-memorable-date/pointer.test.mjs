import { describe } from "vitest";
import { test, expect } from "#components/usa-memorable-date/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  clickCenter,
  expectLabelsInNames,
  pressAndRelease,
} from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  day,
  emptyValues,
  fields,
  month,
  textFields,
  values,
} from "#components/usa-memorable-date/date.mjs";

/** Each of the three fields holds an uncovered 24 by 24 px square. */
async function expectFieldTargetsMeetMinimumSize(page) {
  const targets = page.locator(fields.map(({ id }) => `#${id}`).join(", "));
  const measured = await expectTargetSizeMinimum(targets, { spacing: false });
  expect(measured).toHaveLength(fields.length);
}

/** A click on each visible label moves focus to its field. */
async function expectLabelClickFocusesField(page) {
  for (const field of fields) {
    await clickCenter(
      page,
      page.locator(`.usa-label:text-is("${field.label}")`),
    );
    expect(
      await isFocused(page.locator(`#${field.id}`)),
      `The label click must focus ${field.id}`,
    ).toBe(true);
  }
}

/**
 * Speech input users say what they see: each field's accessible name
 * contains its visible label. The month is the one combobox named with
 * "Month"; the component has no buttons.
 */
async function expectVisibleLabelsInNames(page) {
  expect(
    await page.getByRole("combobox", { name: month.label }).count(),
    `Comboboxes named with "${month.label}"`,
  ).toBe(1);
  await expectLabelsInNames(page, {
    fields: textFields.map(({ label }) => label),
    buttons: page.locator("#memorable-date-example button"),
  });
}

/**
 * Pressing the mouse on the day or year and releasing it away from the field
 * only moves focus there: nothing is typed on press or release.
 */
async function expectPressOnlyFocuses(page, field) {
  await pressAndRelease(page, page.locator(`#${field.id}`), true, async () =>
    expect(await values(page), "Field values on press").toEqual(emptyValues),
  );
  expect(
    await isFocused(page.locator(`#${field.id}`)),
    `${field.id} must have focus after the press`,
  ).toBe(true);
  expect(await values(page), "Field values on release").toEqual(emptyValues);
}

describe("default variant", () => {
  test("[MM-P01] Each field is at least 24px and uncovered", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectFieldTargetsMeetMinimumSize(page);
  });

  test("[MM-P02] Clicking a label moves focus to its field", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectLabelClickFocusesField(page);
  });

  test("[MM-P03] Each field's accessible name contains its visible label", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectVisibleLabelsInNames(page);
  });

  test("[MM-P04] Pressing the day or year and releasing elsewhere only moves focus to it", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    for (const field of textFields) await expectPressOnlyFocuses(page, field);
  });
});

describe("aria-disabled variant", () => {
  test("[MM-P01] Each field is at least 24px and uncovered", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate("aria-disabled");
    await expectFieldTargetsMeetMinimumSize(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the day field is forced to 20px tall.
   * Expected: the target size check rejects the day for holding no uncovered
   * 24 by 24 square.
   */
  test(
    "[MM-P01] A field shorter than 24px fails the target size check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page.addStyleTag({
        content: `#${day.id} { height: 20px !important; min-height: 0 !important; }`,
      });
      await expect(expectFieldTargetsMeetMinimumSize(page)).rejects.toThrow(
        /input#memorable-date-day.* holds no uncovered 24x24 square/,
      );
    },
  );

  /**
   * Scenario: the day label loses its for attribute.
   * Expected: the label click check rejects a click that leaves the day
   * unfocused.
   */
  test(
    "[MM-P02] A label not tied to its field fails the label click check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page
        .locator(`label[for="${day.id}"]`)
        .evaluate((label) => label.removeAttribute("for"));
      await expect(expectLabelClickFocusesField(page)).rejects.toThrow(
        `The label click must focus ${day.id}`,
      );
    },
  );

  /**
   * Scenario: the day field gets aria-label="Date part 2".
   * Expected: the label-in-name check finds no textbox named with "Day".
   */
  test(
    "[MM-P03] A field whose name omits its label fails the label-in-name check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page
        .locator(`#${day.id}`)
        .evaluate((field) => field.setAttribute("aria-label", "Date part 2"));
      await expect(expectVisibleLabelsInNames(page)).rejects.toThrow(
        'Fields named with "Day"',
      );
    },
  );

  /**
   * Scenario: the day field types "2" on mouse down.
   * Expected: the pointer cancellation check rejects the value typed on press.
   */
  test(
    "[MM-P04] A field that types on mouse down fails the pointer cancellation check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page.locator(`#${day.id}`).evaluate((field) =>
        field.addEventListener("mousedown", () => {
          field.value = "2";
        }),
      );
      await expect(expectPressOnlyFocuses(page, day)).rejects.toThrow(
        "Field values on press",
      );
    },
  );
});
