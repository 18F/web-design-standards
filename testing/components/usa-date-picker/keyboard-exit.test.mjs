import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import { forRow } from "#support/rows.mjs";
import {
  calendar,
  focusedChoice,
  focusedDate,
  formatted,
  input,
  internal,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

const views = ["date", "month", "year"];
const examples = {
  default: { displayed: "", submitted: "", next: "2026-06-16" },
  "default-date": {
    displayed: "03/06/1995",
    submitted: "1995-03-06",
    next: "1995-03-07",
  },
  "range-date": { displayed: "", submitted: "", next: "2026-06-16" },
  "restricted-date": { displayed: "", submitted: "", next: "1995-03-14" },
};

/**
 * Loads `variant`, opens the calendar from the toggle with Enter and, for the
 * month or year view, opens that view from its selection button.
 */
async function openView(page, open, variant, view) {
  const example = examples[variant];
  await open(variant);
  expect(await page.locator(input).inputValue()).toBe(example.displayed);
  expect(await page.locator(internal).inputValue()).toBe(example.submitted);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, "#before-date-picker");
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, input);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, toggle);
  await page.keyboard.press("Enter");
  expect(await page.locator(calendar).isVisible()).toBe(true);
  await expectFocusMatches(page, focusedDate);
  if (view !== "date") {
    await tabTo(page, `.usa-date-picker__calendar__${view}-selection`, {
      key: "Shift+Tab",
    });
    await page.keyboard.press("Enter");
    await expectFocusMatches(page, focusedChoice(view));
  }
}

/**
 * Real typing after the calendar closes proves the restored field is operable,
 * and Tab still leaves the component.
 */
async function continueEditing(page, variant) {
  const edited = variant === "restricted-date" ? "1995-03-10" : "2026-07-20";
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(formatted(edited));
  expect(await page.locator(input).inputValue()).toBe(formatted(edited));
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, toggle);
  expect(await page.locator(internal).inputValue()).toBe(edited);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, "#after-date-picker");
  expect(await page.locator(calendar).isVisible()).toBe(false);
}

/**
 * ArrowLeft moves the highlight (or, where bounds leave one choice, cannot),
 * then Escape closes without committing and returns focus to the field.
 */
async function expectEscapeKeepsValue(page, open, variant, view) {
  const example = examples[variant];
  await openView(page, open, variant, view);
  const choice = focusedChoice(view);
  const attribute = view === "month" ? "data-label" : "data-value";
  const original = await page.locator(choice).getAttribute(attribute);
  expect(original).not.toBeNull();
  await page.keyboard.press("ArrowLeft");
  await expectFocusMatches(page, choice);
  const moved = await page.locator(choice).getAttribute(attribute);
  if (variant === "restricted-date" && view !== "date") {
    expect(moved).toBe(original);
    expect(
      await page
        .locator(`.usa-date-picker__calendar__${view}:not(:disabled)`)
        .count(),
    ).toBe(1);
  } else {
    expect(moved).not.toBe(original);
  }
  await page.keyboard.press("Escape");
  expect(await page.locator(calendar).isVisible()).toBe(false);
  await expectFocusMatches(page, input);
  expect(await page.locator(input).inputValue()).toBe(example.displayed);
  expect(await page.locator(internal).inputValue()).toBe(example.submitted);
  await continueEditing(page, variant);
}

/**
 * Enter on the month or year choice returns to the dates; one arrow moves to
 * the next available date and Enter commits exactly that date.
 */
async function expectSelectionCommits(page, open, variant, view) {
  const { next } = examples[variant];
  await openView(page, open, variant, view);
  if (view !== "date") await page.keyboard.press("Enter");
  await expectFocusMatches(page, focusedDate);
  await page.keyboard.press(
    variant === "restricted-date" ? "ArrowLeft" : "ArrowRight",
  );
  await expectFocusMatches(page, focusedDate);
  expect(await page.locator(focusedDate).getAttribute("data-value")).toBe(next);
  await page.keyboard.press("Enter");
  expect(await page.locator(calendar).isVisible()).toBe(false);
  await expectFocusMatches(page, input);
  expect(await page.locator(input).inputValue()).toBe(formatted(next));
  expect(await page.locator(internal).inputValue()).toBe(next);
  await continueEditing(page, variant);
}

/** Runs `check` once in each of the date, month and year views. */
async function forEachView(page, open, variant, check) {
  for (const view of views)
    await forRow(`${view} view`, () => check(page, open, variant, view));
}

describe("default variant opened on June 15, 2026", () => {
  test("[DP-K05] In each view, Escape keeps the empty value and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(page, openDatePicker, "default", expectEscapeKeepsValue);
  });

  test("[DP-K05] In each view, selecting June 16 commits it and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(page, openDatePicker, "default", expectSelectionCommits);
  });
});

describe("default-date variant opened on March 6, 1995", () => {
  test("[DP-K05] In each view, Escape keeps March 6 and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(
      page,
      openDatePicker,
      "default-date",
      expectEscapeKeepsValue,
    );
  });

  test("[DP-K05] In each view, selecting March 7 commits it and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(
      page,
      openDatePicker,
      "default-date",
      expectSelectionCommits,
    );
  });
});

describe("range-date variant with a range date of January 7, 2022", () => {
  test("[DP-K05] In each view, Escape keeps the empty value and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(
      page,
      openDatePicker,
      "range-date",
      expectEscapeKeepsValue,
    );
  });

  test("[DP-K05] In each view, selecting June 16, 2026 commits it and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(
      page,
      openDatePicker,
      "range-date",
      expectSelectionCommits,
    );
  });
});

describe("restricted-date variant limited to March 6 through 15, 1995", () => {
  test("[DP-K05] In each view, Escape keeps the empty value and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(
      page,
      openDatePicker,
      "restricted-date",
      expectEscapeKeepsValue,
    );
  });

  test("[DP-K05] In each view, selecting March 14 commits it and returns focus, and Tab leaves after editing", async ({
    page,
    openDatePicker,
  }) => {
    await forEachView(
      page,
      openDatePicker,
      "restricted-date",
      expectSelectionCommits,
    );
  });
});
