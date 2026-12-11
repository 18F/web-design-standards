import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import {
  activeMatches,
  expectFocusMatches,
  isFocused,
  tabTo,
} from "#support/focus.mjs";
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

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** The one element matching `selector` is a button with that accessible name. */
async function expectNamedControl(page, selector, name, options = {}) {
  const control = page.locator(selector);
  expect(await control.count(), `${selector} count`).toBe(1);
  expect(
    await control
      .and(page.getByRole("button", { name, exact: true, ...options }))
      .count(),
    `${selector} must be a button named "${name}"`,
  ).toBe(1);
}

/** Exactly one enabled date is marked focused and holds real keyboard focus. */
async function currentDate(page) {
  expect(await page.locator(focusedDate).count(), "Focused date count").toBe(1);
  expect(
    await activeMatches(page, focusedDate),
    "Real keyboard focus must follow the marked date",
  ).toBe(true);
  expect(
    await page.locator(focusedDate).isDisabled(),
    "The focused date must be enabled",
  ).toBe(false);
  return page.locator(focusedDate).getAttribute("data-value");
}

/**
 * Enter on the focused date closes the calendar, fills both inputs and
 * returns focus to the field.
 */
async function commitDate(page, iso) {
  expect(await currentDate(page)).toBe(iso);
  await page.keyboard.press("Enter");
  expect(await page.locator(`${calendar}[hidden]`).count()).toBe(1);
  expect(await page.locator(input).inputValue()).toBe(formatted(iso));
  expect(await page.locator(internal).inputValue()).toBe(iso);
  await expectFocusMatches(page, input);
}

/**
 * Loads `variant`, reaches the named toggle with Tab, opens it with Space and
 * checks the initially focused date.
 */
async function openCalendar(page, open, variant, initial) {
  await open(variant);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, "#before-date-picker");
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, input);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, toggle);
  await expectNamedControl(page, toggle, "Toggle calendar");
  await page.keyboard.press("Space");
  expect(await page.locator(`${calendar}:not([hidden])`).count()).toBe(1);
  expect(await currentDate(page)).toBe(initial);
}

/** The month or year choice holds real focus, is enabled and has that name. */
async function expectFocusedChoice(page, view, choice) {
  const selector = focusedChoice(view);
  await expectFocusMatches(page, selector);
  expect(await page.locator(selector).count()).toBe(1);
  expect(await page.locator(selector).isDisabled()).toBe(false);
  expect(
    await isFocused(page.getByRole("button", { name: choice, exact: true })),
    `The focused button must be named "${choice}"`,
  ).toBe(true);
  expect(
    await page
      .locator(selector)
      .getAttribute(view === "month" ? "data-label" : "data-value"),
  ).toBe(choice);
}

/**
 * Opens the calendar, reaches the month or year selection button with
 * Shift+Tab, checks its name and opens that view with Space.
 */
async function openSelectionView(page, open, variant, date, view) {
  await openCalendar(page, open, variant, date);
  const [year, month] = date.split("-");
  const choice = view === "month" ? months[month - 1] : year;
  const selector = `.usa-date-picker__calendar__${view}-selection`;
  await tabTo(page, selector, { key: "Shift+Tab" });
  await expectNamedControl(page, selector, `${choice}. Select ${view}`);
  await page.keyboard.press("Space");
  await expectFocusedChoice(page, view, choice);
}

/**
 * The date `iso` would become after choosing `choice` in the month or year view.
 */
function dateWithChoice(iso, view, choice) {
  const [year, month, day] = iso.split("-");
  return view === "month"
    ? `${year}-${String(months.indexOf(choice) + 1).padStart(2, "0")}-${day}`
    : `${choice}-${month}-${day}`;
}

/**
 * Each row opens a fresh calendar on `date`, presses one key and commits the
 * date it reaches.
 */
async function expectDateKeys(page, open, variant, date, rows) {
  for (const [key, expected] of rows)
    await forRow(key, async () => {
      await openCalendar(page, open, variant, date);
      await page.keyboard.press(key);
      await commitDate(page, expected);
    });
}

/**
 * Each row opens a fresh month or year view, presses one key, checks the
 * focused choice and commits the matching date.
 */
async function expectGridKeys(page, open, variant, date, view, rows) {
  for (const [key, choice] of rows)
    await forRow(`${view} ${key}`, async () => {
      await openSelectionView(page, open, variant, date, view);
      await page.keyboard.press(key);
      await expectFocusedChoice(page, view, choice);
      await page.keyboard.press("Enter");
      await commitDate(page, dateWithChoice(date, view, choice));
    });
}

/**
 * Opens the month or year view, moves one choice with ArrowRight and commits.
 */
async function expectNextChoice(page, open, variant, date, view, choice) {
  await openSelectionView(page, open, variant, date, view);
  await page.keyboard.press("ArrowRight");
  await expectFocusedChoice(page, view, choice);
  await page.keyboard.press("Enter");
  await commitDate(page, dateWithChoice(date, view, choice));
}

/**
 * With only one month or year in range, the other choices render disabled and
 * arrow keys cannot move focus off the available one.
 */
async function expectSoleChoice(page, open, view, choice) {
  await openSelectionView(page, open, "restricted-date", "1995-03-15", view);
  const choices = `.usa-date-picker__calendar__${view}`;
  expect(await page.locator(choices).count()).toBeGreaterThan(1);
  expect(await page.locator(`${choices}:enabled`).count()).toBe(1);
  expect(
    await page
      .locator(`${choices}:enabled`)
      .getAttribute(view === "month" ? "data-label" : "data-value"),
  ).toBe(choice);
  await page.keyboard.press("ArrowRight");
  await expectFocusedChoice(page, view, choice);
  await page.keyboard.press("Enter");
  await commitDate(page, "1995-03-15");
}

const yearChunk = {
  previous: {
    selector: ".usa-date-picker__calendar__previous-year-chunk",
    name: "Navigate back 12 years",
    reach: "Shift+Tab",
    back: "Tab",
    first: "2004",
    last: "2015",
    choice: "2014",
  },
  next: {
    selector: ".usa-date-picker__calendar__next-year-chunk",
    name: "Navigate forward 12 years",
    reach: "Tab",
    back: "Shift+Tab",
    first: "2028",
    last: "2039",
    choice: "2038",
  },
};

/**
 * Activates a 12-year button from the 2026 year view, checks the new window
 * and commits the focused year. `edge` expects the button to disable itself
 * once the window reaches the configured bound.
 */
async function expectYearWindow(page, open, variant, direction, edge) {
  const chunk = yearChunk[direction];
  await openSelectionView(page, open, variant, "2026-06-15", "year");
  const control = page.locator(chunk.selector);
  if (edge) expect(await control.isDisabled()).toBe(false);
  await tabTo(page, chunk.selector, { key: chunk.reach });
  await expectNamedControl(page, chunk.selector, chunk.name);
  await page.keyboard.press("Space");
  const years = page.locator(`${calendar} .usa-date-picker__calendar__year`);
  expect(await years.first().textContent()).toBe(chunk.first);
  expect(await years.last().textContent()).toBe(chunk.last);
  if (edge) expect(await control.isDisabled()).toBe(true);
  await tabTo(page, focusedChoice("year"), { key: chunk.back });
  await expectFocusedChoice(page, "year", chunk.choice);
  await page.keyboard.press("Enter");
  await commitDate(page, `${chunk.choice}-06-15`);
}

describe("default variant opened on June 15, 2026", () => {
  /**
   * Scenario: from June 15, each arrow key, Home, End, PageUp, PageDown,
   * Shift+PageUp and Shift+PageDown is pressed in a fresh calendar.
   * Expected: focus reaches the documented date and Enter commits it.
   */
  test("[DP-K01] Each date grid key moves focus to its documented date and Enter commits it", async ({
    page,
    openDatePicker,
  }) => {
    await expectDateKeys(page, openDatePicker, "default", "2026-06-15", [
      ["ArrowLeft", "2026-06-14"],
      ["ArrowRight", "2026-06-16"],
      ["ArrowUp", "2026-06-08"],
      ["ArrowDown", "2026-06-22"],
      ["Home", "2026-06-14"],
      ["End", "2026-06-20"],
      ["PageUp", "2026-05-15"],
      ["PageDown", "2026-07-15"],
      ["Shift+PageUp", "2025-06-15"],
      ["Shift+PageDown", "2027-06-15"],
    ]);
  });

  test("[DP-K02] Each named previous and next month and year button moves the calendar and Enter commits the date", async ({
    page,
    openDatePicker,
  }) => {
    for (const [control, name, expected] of [
      ["previous-month", "Navigate back one month", "2026-05-15"],
      ["next-month", "Navigate forward one month", "2026-07-15"],
      ["previous-year", "Navigate back one year", "2025-06-15"],
      ["next-year", "Navigate forward one year", "2027-06-15"],
    ])
      await forRow(control, async () => {
        await openCalendar(page, openDatePicker, "default", "2026-06-15");
        const selector = `.usa-date-picker__calendar__${control}`;
        await tabTo(page, selector, { key: "Shift+Tab" });
        await expectNamedControl(page, selector, name);
        await page.keyboard.press("Space");
        expect(await page.locator(focusedDate).getAttribute("data-value")).toBe(
          expected,
        );
        await tabTo(page, focusedDate);
        await commitDate(page, expected);
      });
  });

  test("[DP-K02] ArrowRight in the month view moves from June to July and Enter commits July 15", async ({
    page,
    openDatePicker,
  }) => {
    await expectNextChoice(
      page,
      openDatePicker,
      "default",
      "2026-06-15",
      "month",
      "July",
    );
  });

  test("[DP-K02] ArrowRight in the year view moves from 2026 to 2027 and Enter commits June 15, 2027", async ({
    page,
    openDatePicker,
  }) => {
    await expectNextChoice(
      page,
      openDatePicker,
      "default",
      "2026-06-15",
      "year",
      "2027",
    );
  });

  test("[DP-K02-grid] Each other month grid key from June focuses its documented month and Enter commits it", async ({
    page,
    openDatePicker,
  }) => {
    await expectGridKeys(
      page,
      openDatePicker,
      "default",
      "2026-06-15",
      "month",
      [
        ["ArrowUp", "March"],
        ["ArrowDown", "September"],
        ["ArrowLeft", "May"],
        ["Home", "April"],
        ["End", "June"],
        ["PageUp", "January"],
        ["PageDown", "December"],
      ],
    );
  });

  test("[DP-K02-grid] Each other year grid key from 2026 focuses its documented year and Enter commits it", async ({
    page,
    openDatePicker,
  }) => {
    await expectGridKeys(
      page,
      openDatePicker,
      "default",
      "2026-06-15",
      "year",
      [
        ["ArrowUp", "2023"],
        ["ArrowDown", "2029"],
        ["ArrowLeft", "2025"],
        ["Home", "2025"],
        ["End", "2027"],
        ["PageUp", "2014"],
        ["PageDown", "2038"],
      ],
    );
  });

  test("[DP-K04] The named back 12 years button shows 2004 to 2015 and Enter commits the focused 2014", async ({
    page,
    openDatePicker,
  }) => {
    await expectYearWindow(page, openDatePicker, "default", "previous", false);
  });

  test("[DP-K04] The named forward 12 years button shows 2028 to 2039 and Enter commits the focused 2038", async ({
    page,
    openDatePicker,
  }) => {
    await expectYearWindow(page, openDatePicker, "default", "next", false);
  });
});

describe("default-date variant opened on March 6, 1995", () => {
  test("[DP-K02] ArrowRight in the month view moves from March to April and Enter commits April 6", async ({
    page,
    openDatePicker,
  }) => {
    await expectNextChoice(
      page,
      openDatePicker,
      "default-date",
      "1995-03-06",
      "month",
      "April",
    );
  });

  test("[DP-K02] ArrowRight in the year view moves from 1995 to 1996 and Enter commits March 6, 1996", async ({
    page,
    openDatePicker,
  }) => {
    await expectNextChoice(
      page,
      openDatePicker,
      "default-date",
      "1995-03-06",
      "year",
      "1996",
    );
  });

  test("[DP-K02-grid] Each other month grid key from March focuses its documented month and Enter commits it", async ({
    page,
    openDatePicker,
  }) => {
    await expectGridKeys(
      page,
      openDatePicker,
      "default-date",
      "1995-03-06",
      "month",
      [
        ["ArrowUp", "January"],
        ["ArrowDown", "June"],
        ["ArrowLeft", "February"],
        ["Home", "January"],
        ["End", "March"],
        ["PageUp", "January"],
        ["PageDown", "December"],
      ],
    );
  });

  test("[DP-K02-grid] Each other year grid key from 1995 focuses its documented year and Enter commits it", async ({
    page,
    openDatePicker,
  }) => {
    await expectGridKeys(
      page,
      openDatePicker,
      "default-date",
      "1995-03-06",
      "year",
      [
        ["ArrowUp", "1992"],
        ["ArrowDown", "1998"],
        ["ArrowLeft", "1994"],
        ["Home", "1995"],
        ["End", "1997"],
        ["PageUp", "1983"],
        ["PageDown", "2007"],
      ],
    );
  });
});

describe("restricted-date variant limited to March 6 through 15, 1995", () => {
  test("[DP-K01] ArrowRight, PageDown and Shift+PageDown keep focus on the March 15 maximum, which Enter commits", async ({
    page,
    openDatePicker,
  }) => {
    await openCalendar(page, openDatePicker, "restricted-date", "1995-03-15");
    for (const key of ["ArrowRight", "PageDown", "Shift+PageDown"]) {
      await page.keyboard.press(key);
      expect(await currentDate(page), `Date after ${key}`).toBe("1995-03-15");
    }
    await commitDate(page, "1995-03-15");
  });

  test("[DP-K01] PageUp stops at the March 6 minimum, ArrowLeft stays there and Enter commits it", async ({
    page,
    openDatePicker,
  }) => {
    await openCalendar(page, openDatePicker, "restricted-date", "1995-03-15");
    await page.keyboard.press("PageUp");
    expect(await currentDate(page)).toBe("1995-03-06");
    await page.keyboard.press("ArrowLeft");
    await commitDate(page, "1995-03-06");
  });

  test("[DP-K03] Tab skips the disabled previous and next month and year buttons and a date stays selectable", async ({
    page,
    openDatePicker,
  }) => {
    await openCalendar(page, openDatePicker, "restricted-date", "1995-03-15");
    const unavailable = [
      "previous-month",
      "next-month",
      "previous-year",
      "next-year",
    ].map((control) => `.usa-date-picker__calendar__${control}`);
    for (const selector of unavailable) {
      expect(await page.locator(selector).count()).toBe(1);
      expect(
        await page.locator(selector).isDisabled(),
        `${selector} must be disabled`,
      ).toBe(true);
    }
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(
          (query) => document.activeElement.matches(query),
          unavailable.join(","),
        ),
      ).toBe(false);
      expect(await page.evaluate(() => document.hasFocus())).toBe(true);
    }
    await tabTo(page, focusedDate);
    await commitDate(page, "1995-03-15");
  });

  test("[DP-K02] The month view offers March as its only enabled choice and ArrowRight keeps focus there", async ({
    page,
    openDatePicker,
  }) => {
    await expectSoleChoice(page, openDatePicker, "month", "March");
  });

  test("[DP-K02] The year view offers 1995 as its only enabled choice and ArrowRight keeps focus there", async ({
    page,
    openDatePicker,
  }) => {
    await expectSoleChoice(page, openDatePicker, "year", "1995");
  });

  test("[DP-K02-grid] Every month grid key keeps focus on March and Enter commits March 15", async ({
    page,
    openDatePicker,
  }) => {
    await expectGridKeys(
      page,
      openDatePicker,
      "restricted-date",
      "1995-03-15",
      "month",
      [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "Home",
        "End",
        "PageUp",
        "PageDown",
      ].map((key) => [key, "March"]),
    );
  });

  test("[DP-K02-grid] Every year grid key keeps focus on 1995 and Enter commits March 15", async ({
    page,
    openDatePicker,
  }) => {
    await expectGridKeys(
      page,
      openDatePicker,
      "restricted-date",
      "1995-03-15",
      "year",
      [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "Home",
        "End",
        "PageUp",
        "PageDown",
      ].map((key) => [key, "1995"]),
    );
  });

  test("[DP-K04] Both 12-year buttons are named and disabled, and Tab and Shift+Tab skip them", async ({
    page,
    openDatePicker,
  }) => {
    await openSelectionView(
      page,
      openDatePicker,
      "restricted-date",
      "1995-03-15",
      "year",
    );
    for (const { selector, name } of Object.values(yearChunk)) {
      expect(await page.locator(selector).isDisabled()).toBe(true);
      await expectNamedControl(page, selector, name, { disabled: true });
    }
    const chunks = Object.values(yearChunk)
      .map(({ selector }) => selector)
      .join(",");
    for (const key of ["Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      expect(
        await activeMatches(page, chunks),
        `Focus after ${key} must not be on a 12-year button`,
      ).toBe(false);
      await tabTo(page, focusedChoice("year"), { key });
    }
    await expectFocusedChoice(page, "year", "1995");
    await page.keyboard.press("Enter");
    await commitDate(page, "1995-03-15");
  });
});

describe("leap-boundary configuration opened on February 28, 2024", () => {
  test("[DP-K01] ArrowRight visits February 29, then March 1, which Enter commits", async ({
    page,
    openDatePicker,
  }) => {
    await openCalendar(page, openDatePicker, "leap-boundary", "2024-02-28");
    await page.keyboard.press("ArrowRight");
    expect(await currentDate(page)).toBe("2024-02-29");
    await page.keyboard.press("ArrowRight");
    await commitDate(page, "2024-03-01");
  });

  test("[DP-K01] Keys past either bound keep focus on February 27 or March 2, and Enter commits March 2", async ({
    page,
    openDatePicker,
  }) => {
    await openCalendar(page, openDatePicker, "leap-boundary", "2024-02-28");
    await page.keyboard.press("ArrowLeft");
    expect(await currentDate(page)).toBe("2024-02-27");
    await page.keyboard.press("ArrowLeft");
    expect(await currentDate(page)).toBe("2024-02-27");
    await page.keyboard.press("PageDown");
    expect(await currentDate(page)).toBe("2024-03-02");
    await page.keyboard.press("Shift+PageDown");
    await commitDate(page, "2024-03-02");
  });
});

describe("year-boundary configuration opened on December 31, 2026", () => {
  test("[DP-K01] ArrowRight crosses into January 1, 2027, which Enter commits", async ({
    page,
    openDatePicker,
  }) => {
    await expectDateKeys(page, openDatePicker, "year-boundary", "2026-12-31", [
      ["ArrowRight", "2027-01-01"],
    ]);
  });
});

describe("month-end configuration opened on January 31, 2026", () => {
  test("[DP-K01-clamp] PageDown clamps to February 28, 2026, which Enter commits", async ({
    page,
    openDatePicker,
  }) => {
    await expectDateKeys(page, openDatePicker, "month-end", "2026-01-31", [
      ["PageDown", "2026-02-28"],
    ]);
  });
});

describe("leap-day configuration opened on February 29, 2024", () => {
  test("[DP-K01-clamp] Shift+PageDown clamps to February 28, 2025, which Enter commits", async ({
    page,
    openDatePicker,
  }) => {
    await expectDateKeys(page, openDatePicker, "leap-day", "2024-02-29", [
      ["Shift+PageDown", "2025-02-28"],
    ]);
  });
});

describe("year-window-bounds configuration limited to 2010 through 2038", () => {
  test("[DP-K04] The back 12 years button disables itself at the 2004 to 2015 edge and Enter commits 2014", async ({
    page,
    openDatePicker,
  }) => {
    await expectYearWindow(
      page,
      openDatePicker,
      "year-window-bounds",
      "previous",
      true,
    );
  });

  test("[DP-K04] The forward 12 years button disables itself at the 2028 to 2039 edge and Enter commits 2038", async ({
    page,
    openDatePicker,
  }) => {
    await expectYearWindow(
      page,
      openDatePicker,
      "year-window-bounds",
      "next",
      true,
    );
  });
});
