import { describe } from "vitest";
import { test, expect } from "#components/usa-memorable-date/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocus, expectFocusSequence } from "#support/focus.mjs";
import {
  after,
  before,
  day,
  fields,
  fillDate,
  month,
  tabToField,
  textFields,
  values,
  year,
} from "#components/usa-memorable-date/date.mjs";

const ids = fields.map(({ id }) => id);

/**
 * Tab from the sentinel visits the month, day and year, then the next
 * control; Shift+Tab walks back out the same way.
 */
async function expectTabThroughFields(page) {
  await page.locator(`#${before}`).focus();
  await expectFocusSequence(page, "Tab", [...ids, after]);
  await expectFocusSequence(
    page,
    "Shift+Tab",
    [...ids].reverse().concat(before),
  );
}

/**
 * Records form submissions, unloads and every focus change from now on, so a
 * test can prove an action changed none of them.
 */
async function watchContext(page) {
  await page.evaluate(() => {
    window.contextChanges = [];
    document.addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        window.contextChanges.push(`submit ${event.target.className}`);
      },
      true,
    );
    document.addEventListener(
      "focusin",
      (event) => window.contextChanges.push(`focus ${event.target.id}`),
      true,
    );
    window.addEventListener("beforeunload", () =>
      window.contextChanges.push("navigation"),
    );
  });
}

/** Expects nothing logged since watchContext and `field` still focused. */
async function expectNoLoggedChange(page, field) {
  const changes = await page.evaluate(() => window.contextChanges);
  expect(changes.join("; "), "Context changes").toBe("");
  await expectFocus(page, field.id);
}

/** Tab moves focus from the sentinel to the month and changes nothing else. */
async function expectFocusChangesNothing(page) {
  await page.locator(`#${before}`).focus();
  await watchContext(page);
  await expectNoContextChange(page, async () => {
    await page.keyboard.press("Tab");
    await expectFocus(page, month.id);
    expect(await page.evaluate(() => window.contextChanges)).toEqual([
      `focus ${month.id}`,
    ]);
    await page.evaluate(() => {
      window.contextChanges = [];
    });
  });
  await expectNoLoggedChange(page, month);
}

/**
 * Choosing a month with type-ahead and typing the day and year each change
 * only that field's value: nothing submits, navigates or moves focus.
 */
async function expectEntryChangesNothing(page) {
  for (const field of fields) {
    await tabToField(page, field);
    await watchContext(page);
    await expectNoContextChange(page, async () => {
      await page.keyboard.type(field.keys);
    });
    expect(
      (await values(page))[field.id],
      `${field.id} value after typing "${field.keys}"`,
    ).toBe(field.value);
    await expectNoLoggedChange(page, field);
  }
}

/**
 * Typing the letters of a month into the focused, closed select chooses
 * that month in place: December for "dec", with focus left on the month.
 */
async function expectTypeAheadChoosesMonth(page) {
  await tabToField(page, month);
  await page.keyboard.type(month.keys);
  expect((await values(page))[month.id], "Month after type-ahead").toBe(
    month.value,
  );
  expect(
    await page
      .locator(`#${month.id}`)
      .evaluate((select) => select.selectedOptions[0].textContent),
  ).toBe(month.text);
  await expectFocus(page, month.id);
}

/**
 * Typing one digit more than the day and year accept leaves exactly as many
 * digits as their maxlength: "123" gives "12" and "198765" gives "1987".
 */
async function expectDigitsStopAtMaxLength(page) {
  for (const field of textFields) {
    const keys = `${field.keys}${field === day ? "3" : "65"}`;
    await tabToField(page, field);
    await page.keyboard.type(keys);
    expect(
      (await values(page))[field.id],
      `${field.id} value after typing "${keys}"`,
    ).toBe(keys.slice(0, field.maxLength));
    expect(field.value).toHaveLength(field.maxLength);
  }
}

describe("default variant", () => {
  test("[MM-K01] Tab and Shift+Tab move through the month, day and year and out", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectTabThroughFields(page);
  });

  test("[MM-K02] Tab and Shift+Tab leave the fields once a date is filled in", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await fillDate(page);
    await expectTabThroughFields(page);
  });

  test("[MM-K03] Typing letters in the month chooses a month in place", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectTypeAheadChoosesMonth(page);
  });

  test("[MM-K04] Typing in the day and year stops at 2 and 4 digits", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate();
    await expectDigitsStopAtMaxLength(page);
  });

  test("[MM-K07] Focusing the month with Tab does not submit, navigate or move focus", async ({
    page,
    openMemorableDate,
  }) => {
    await observeWindowRequests(page);
    await openMemorableDate();
    await expectFocusChangesNothing(page);
  });

  test("[MM-K08] Choosing a month and typing a day and year do not submit, navigate or move focus", async ({
    page,
    openMemorableDate,
  }) => {
    await observeWindowRequests(page);
    await openMemorableDate();
    await expectEntryChangesNothing(page);
  });
});

describe("disabled variant", () => {
  test("[MM-K05] Tab and Shift+Tab skip the disabled fields", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate("disabled");
    await page.locator(`#${before}`).focus();
    await expectFocusSequence(page, "Tab", [after]);
    await expectFocusSequence(page, "Shift+Tab", [before]);
  });
});

describe("aria-disabled variant", () => {
  test("[MM-K06] Tab and Shift+Tab still reach the aria-disabled fields", async ({
    page,
    openMemorableDate,
  }) => {
    await openMemorableDate("aria-disabled");
    await expectTabThroughFields(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the day field moves focus to the year once it holds two digits.
   * Expected: the check logs the focus change and rejects the typing.
   */
  test(
    "[MM-K08] A day field that moves focus to the year fails the context change check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await observeWindowRequests(page);
      await openMemorableDate();
      await page.locator(`#${day.id}`).evaluate(
        (field, next) =>
          field.addEventListener("input", () => {
            if (field.value.length === 2) document.getElementById(next).focus();
          }),
        year.id,
      );
      await expect(expectEntryChangesNothing(page)).rejects.toThrow(
        `Context changes: expected 'focus ${year.id}`,
      );
    },
  );

  /**
   * Scenario: the day field loses its maxlength.
   * Expected: the maxlength check rejects the third typed digit.
   */
  test(
    "[MM-K04] A day field without maxlength fails the maxlength check",
    { tags: ["control"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate();
      await page
        .locator(`#${day.id}`)
        .evaluate((field) => field.removeAttribute("maxlength"));
      await expect(expectDigitsStopAtMaxLength(page)).rejects.toThrow(
        `${day.id} value after typing "123"`,
      );
    },
  );
});
