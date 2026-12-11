import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import {
  composite,
  contrast,
  expectBorderContrast,
  expectChoiceStandsOut,
  expectCssIconPainted,
  expectEachTextContrast,
  expectFocusRingContrastAfter,
  expectFocusRingPainted,
  expectTextContrast,
  lightnessDifferenceMinimum,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import {
  focusedChoice,
  openView,
  selectionButton,
} from "#components/usa-date-picker/calendar.mjs";
import {
  dateButton,
  daysOf,
  end,
  keyboardPreviewSteps,
  openCalendarByKeyboard,
  openEndAfterStart,
  previewByKeyboard,
  rangeMarks,
  start,
  typeDate,
} from "#components/usa-date-range-picker/range.mjs";

const rangeDate = ".usa-date-picker__calendar__date--range-date";
const rangeDateEnd = ".usa-date-picker__calendar__date--range-date-end";
const withinRange = ".usa-date-picker__calendar__date--within-range";
const rangeMarked = `${rangeDate}, ${rangeDateEnd}, ${withinRange}, .usa-date-picker__calendar__date--selected`;
const ordinaryDate = `.usa-date-picker__calendar__date--current-month:not(${rangeDate}, ${withinRange}, .usa-date-picker__calendar__date--focused, [disabled], :hover)`;
/** A style rule recoloring range dates light gray, plus `declarations`. */
const lightGrayRangeDate = (declarations = "") =>
  `${rangeDate} { background-color: #dfe1e2 !important; color: #1b1b1b !important; ${declarations}}`;
/** The mouse preview runs from June 16 to June 25. */
const hoveredDate = "2026-06-25";

const navigationOf = (picker) =>
  ["previous-year", "previous-month", "next-month", "next-year"].map(
    (name) => `${picker.openCalendar} .usa-date-picker__calendar__${name}`,
  );
const yearNavigationOf = (picker) =>
  ["previous-year-chunk", "next-year-chunk"].map(
    (name) => `${picker.openCalendar} .usa-date-picker__calendar__${name}`,
  );
const choiceOf = (picker, view, modifier = "") =>
  `${picker.openCalendar} .usa-date-picker__calendar__${view}${modifier}`;
const selectionButtonOf = (picker, view) =>
  `${picker.openCalendar} ${selectionButton(view)}`;

/** `first` and `second` differ in lightness by at least 3:1. */
function expectLightnessDifference(first, second, description) {
  expect(
    contrast(first, second),
    `${description} lightness difference`,
  ).toBeGreaterThanOrEqual(lightnessDifferenceMinimum);
}

/** The painted text color of a disabled date after its opacity. */
async function disabledTextColor(locator, background) {
  const { color, opacity } = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { color: style.color, opacity: Number(style.opacity) };
  });
  const channels = rgb(color);
  return composite(
    [...channels.slice(0, 3), channels[3] * opacity],
    background,
  );
}

/**
 * The open calendar of `picker` paints `first` as the range start, `last` as
 * the range end and `within` as the dates between them.
 */
async function expectRangePainted(page, picker, { first, last, within }) {
  expect(
    await rangeMarks(page, picker),
    `${picker.side} calendar range marks`,
  ).toMatchObject({ start: [first], end: [last], within });
}

/** Hovers the mouse over June 25 in the end calendar to preview a range. */
async function previewByMouse(page) {
  await openEndAfterStart(page);
  await page.locator(dateButton(end, hoveredDate)).hover();
}

/**
 * Every date the open calendar of `picker` marks with `modifier` stands out
 * from an ordinary date by a fill that differs in lightness or by an outline,
 * and there are at least `minimumCount` of them.
 */
async function expectMarkedDatesStandOut(page, picker, modifier, minimumCount) {
  const calendar = page.locator(picker.openCalendar);
  const marked = calendar.locator(modifier);
  expect(await marked.count(), `${modifier} date count`).toBeGreaterThanOrEqual(
    minimumCount,
  );
  const ordinary = (await solidColors(calendar.locator(ordinaryDate).first()))
    .background;
  for (const date of await marked.all())
    await expectChoiceStandsOut(
      page,
      date,
      ordinary,
      `${await date.getAttribute("data-value")} and ordinary date fill`,
    );
}

/** Escape closes the open calendar of `picker` and focus returns to its field. */
async function closeCalendar(page, picker) {
  await page.keyboard.press("Escape");
  await expectFocusMatches(page, picker.input);
}

/** Shift+Tab reaches each of `selectors` in turn and each shows a ring. */
async function expectRingsByShiftTab(page, selectors) {
  for (const selector of selectors) {
    await tabTo(page, selector, { key: "Shift+Tab" });
    await expectFocusRingPainted(page, page.locator(selector));
  }
}

/**
 * Opens the calendar of `picker` with the keyboard, and Shift+Tab from its
 * focused date reaches the navigation and selection buttons, each showing a
 * focus ring.
 */
async function expectDateViewRings(page, picker) {
  await openCalendarByKeyboard(page, picker);
  const [previousYear, previousMonth, nextMonth, nextYear] =
    navigationOf(picker);
  await expectRingsByShiftTab(page, [
    nextYear,
    nextMonth,
    selectionButtonOf(picker, "year"),
    selectionButtonOf(picker, "month"),
    previousMonth,
    previousYear,
  ]);
  await closeCalendar(page, picker);
}

/**
 * In the calendar of `picker`, the month view's focused month before and
 * after ArrowRight, then the year view's focused year and both year
 * navigation buttons, show a focus ring.
 */
async function expectChoiceRings(page, picker) {
  const focused = (view) => `${picker.root} ${focusedChoice(view)}`;
  await openCalendarByKeyboard(page, picker);
  await openView(page, "month", picker.root);
  await expectFocusRingPainted(page, page.locator(focused("month")));
  await page.keyboard.press("ArrowRight");
  await expectFocusRingPainted(page, page.locator(focused("month")));
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, picker.focusedDate);
  await openView(page, "year", picker.root);
  await expectFocusRingPainted(page, page.locator(focused("year")));
  await expectRingsByShiftTab(page, yearNavigationOf(picker));
  await closeCalendar(page, picker);
}

/**
 * The label, hint and typed date of the field for `picker` have at least
 * 4.5:1 contrast, then in its calendar so do the month and year buttons, the
 * weekday headers and, with at least the `enabled` counts of each, the
 * enabled dates outside the range and the enabled months and years.
 */
async function expectPickerTextContrast(page, picker, enabled) {
  await expectTextContrast(page.locator(picker.label));
  await expectTextContrast(page.locator(picker.hint));
  await expectTextContrast(page.locator(picker.input), {
    state: "entered value",
  });
  await openCalendarByKeyboard(page, picker);
  for (const view of ["month", "year"])
    await expectTextContrast(page.locator(selectionButtonOf(picker, view)));
  await expectEachTextContrast(page.locator(`${picker.openCalendar} th`), {
    minimumCount: 7,
  });
  await expectEachTextContrast(
    page.locator(choiceOf(picker, "date", `:not([disabled], ${rangeMarked})`)),
    { minimumCount: enabled.dates },
  );
  await openView(page, "month", picker.root);
  await expectEachTextContrast(
    page.locator(choiceOf(picker, "month", ":not([disabled])")),
    { minimumCount: enabled.months },
  );
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, picker.focusedDate);
  await openView(page, "year", picker.root);
  await expectEachTextContrast(
    page.locator(choiceOf(picker, "year", ":not([disabled])")),
    { minimumCount: enabled.years },
  );
  await closeCalendar(page, picker);
}

/** Viewport short enough that an open calendar runs past its bottom. */
const shortViewport = { ...desktopContext.viewport, height: 400 };
/** Tab presses that visit every calendar control and wrap past the first. */
const calendarTabStops = 9;

/**
 * Tab through both fields and toggles, opening each calendar with Enter,
 * Tabbing through its controls and closing it with Escape, and each focused
 * control stays in view and uncovered.
 */
async function expectEachFocusStopInView(page) {
  for (const picker of [start, end]) {
    await tabTo(page, picker.input);
    await expectInViewAndUncovered(page.locator(":focus"));
    await page.keyboard.press("Tab");
    await expectInViewAndUncovered(page.locator(":focus"));
    await page.keyboard.press("Enter");
    await expectFocusMatches(page, picker.focusedDate);
    await expectInViewAndUncovered(page.locator(":focus"));
    for (let stop = 0; stop < calendarTabStops; stop += 1) {
      await page.keyboard.press("Tab");
      await expectInViewAndUncovered(page.locator(":focus"));
    }
    await page.keyboard.press("Escape");
    await expectFocusMatches(page, picker.input);
    await expectInViewAndUncovered(page.locator(":focus"));
  }
}

describe("default variant", () => {
  test("[DR-V01] Both fields and toggles show keyboard focus", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    for (const picker of [start, end])
      for (const selector of [picker.input, picker.toggle]) {
        await tabTo(page, selector);
        await expectFocusRingPainted(page, page.locator(selector));
      }
  });

  test("[DR-V01] The navigation and selection buttons of both calendars show keyboard focus", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    for (const picker of [start, end]) await expectDateViewRings(page, picker);
  });

  test("[DR-V01] The month and year choices and year navigation of both calendars show keyboard focus", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    for (const picker of [start, end]) await expectChoiceRings(page, picker);
  });

  test("[DR-V01] The dates of the keyboard range preview show keyboard focus", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await openEndAfterStart(page);
    await expectFocusRingPainted(page, page.locator(end.focusedDate));
    for (let step = 0; step < keyboardPreviewSteps; step += 1) {
      await page.keyboard.press("ArrowRight");
      await expectFocusRingPainted(page, page.locator(end.focusedDate));
    }
  });

  /**
   * Scenario: type June 16, 2026 as the start date and June 19 as the end
   * date, then open each calendar with the keyboard, its month view and its
   * year view.
   * Expected: both labels, hints and typed dates, the month and year buttons,
   * weekday headers and enabled dates outside the range, and the enabled
   * months and years of both calendars have at least 4.5:1 contrast. The
   * start calendar enables May 31 to June 15, January to June and 2016 to
   * 2026 of the 2016 to 2027 year view; the end calendar June 20 to July 4,
   * June to December and 2026 and 2027.
   */
  test("[DR-V02] Field and calendar text of both pickers has at least 4.5:1 contrast in every view", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await typeDate(page, start, "06/16/2026");
    await typeDate(page, end, "06/19/2026");
    await expectPickerTextContrast(page, start, {
      dates: 16,
      months: 6,
      years: 11,
    });
    await expectPickerTextContrast(page, end, {
      dates: 15,
      months: 7,
      years: 2,
    });
  });

  test("[DR-V02] Dates in the keyboard and mouse range previews have at least 4.5:1 contrast", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await previewByKeyboard(page);
    await expectRangePainted(page, end, {
      first: "2026-06-16",
      last: "2026-06-19",
      within: daysOf("2026-06", 17, 18),
    });
    await expectEachTextContrast(
      page.locator(
        `${end.openCalendar} :is(${rangeDate}, ${rangeDateEnd}, ${withinRange})`,
      ),
      { minimumCount: 4, state: "keyboard preview" },
    );
    await openDateRangePicker("default");
    await previewByMouse(page);
    // Hovering marks the dates between without moving the range end.
    await expectRangePainted(page, end, {
      first: "2026-06-16",
      last: "2026-06-16",
      within: daysOf("2026-06", 17, 24),
    });
    await expectEachTextContrast(
      page.locator(`${end.openCalendar} :is(${rangeDate}, ${withinRange})`),
      { minimumCount: 9, state: "mouse preview" },
    );
    await expectTextContrast(page.locator(dateButton(end, hoveredDate)), {
      state: "hovered",
    });
  });

  test("[DR-V03] Both field borders, toggle icons and calendar navigation icons have at least 3:1 contrast", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    for (const picker of [start, end]) {
      await expectBorderContrast(page.locator(picker.input));
      await expectCssIconPainted(page, page.locator(picker.toggle));
    }
    for (const picker of [start, end]) {
      await openCalendarByKeyboard(page, picker);
      for (const selector of navigationOf(picker))
        await expectCssIconPainted(page, page.locator(selector));
      await openView(page, "year", picker.root);
      for (const selector of yearNavigationOf(picker))
        await expectCssIconPainted(page, page.locator(selector));
      await closeCalendar(page, picker);
    }
  });

  /**
   * Scenario: choose June 16 as the start date, open the end calendar and
   * move the keyboard preview to June 19.
   * Expected: each date between the start and the previewed end has a fill
   * that differs from an ordinary date's fill by at least 3:1 in lightness,
   * or an outline with at least 3:1 contrast against it.
   */
  test(
    "[DR-V05] Dates inside the keyboard range preview differ from other dates in lightness or outline",
    { tags: ["DR-WITHIN-RANGE-CONTRAST"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await previewByKeyboard(page);
      await expectMarkedDatesStandOut(page, end, withinRange, 2);
    },
  );

  /**
   * Scenario: choose June 16 as the start date, open the end calendar and
   * hover the mouse over June 25.
   * Expected: each date between the start and the hovered date has a fill
   * that differs from an ordinary date's fill by at least 3:1 in lightness,
   * or an outline with at least 3:1 contrast against it.
   */
  test(
    "[DR-V05] Dates inside the mouse range preview differ from other dates in lightness or outline",
    { tags: ["DR-WITHIN-RANGE-CONTRAST"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await previewByMouse(page);
      await expectMarkedDatesStandOut(page, end, withinRange, 8);
    },
  );

  test("[DR-V07] Each focus stop in both fields and open calendars stays in view and uncovered", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await expectEachFocusStopInView(page);
  });

  test("[DR-V07] Each focus stop in both pickers stays in view and uncovered in a short window", async ({
    page,
    openDateRangePicker,
  }) => {
    await page.setViewportSize(shortViewport);
    await openDateRangePicker("default");
    await expectEachFocusStopInView(page);
  });
});

describe("default-date variant", () => {
  test("[DR-V01] The range start, a date inside the range and the range end show keyboard focus", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, end);
    for (const [iso, presses] of [
      ["1995-03-15", 0],
      ["1995-03-14", 1],
      ["1995-03-06", 8],
    ]) {
      for (let press = 0; press < presses; press += 1)
        await page.keyboard.press("ArrowLeft");
      await expectFocusMatches(page, dateButton(end, iso));
      await expectFocusRingPainted(page, page.locator(end.focusedDate));
    }
  });

  test("[DR-V02] Range dates in both calendars have at least 4.5:1 contrast", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    for (const picker of [start, end]) {
      await openCalendarByKeyboard(page, picker);
      await expectRangePainted(page, picker, {
        first: "1995-03-06",
        last: "1995-03-15",
        within: daysOf("1995-03", 7, 14),
      });
      await expectEachTextContrast(
        page.locator(
          `${picker.openCalendar} :is(${rangeDate}, ${withinRange}, .usa-date-picker__calendar__date--selected)`,
        ),
        { minimumCount: 10, state: "in range" },
      );
      await page.keyboard.press("Escape");
    }
  });

  /**
   * Scenario: open the end calendar of the March 6 to 15, 1995 range with
   * the keyboard, press ArrowLeft to focus March 14 inside the range, then
   * press ArrowLeft eight times to focus the March 6 range start.
   * Expected: each focus ring has at least 3:1 contrast with every prevalent
   * color beside it, inside and outside the ring.
   */
  test(
    "[DR-V04] Focus rings on range dates have at least 3:1 contrast with adjacent colors",
    { tags: ["DP-CALENDAR-FOCUS-CONTRAST"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await openCalendarByKeyboard(page, end);
      await expectFocusRingContrastAfter(
        page,
        dateButton(end, "1995-03-14"),
        () => page.keyboard.press("ArrowLeft"),
      );
      await expectFocusRingContrastAfter(
        page,
        dateButton(end, "1995-03-06"),
        async () => {
          for (let press = 0; press < 8; press += 1)
            await page.keyboard.press("ArrowLeft");
        },
      );
    },
  );

  test("[DR-V05] The range start and end differ from other dates in lightness or outline", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    for (const picker of [start, end]) {
      await openCalendarByKeyboard(page, picker);
      await expectMarkedDatesStandOut(
        page,
        picker,
        `:is(${rangeDate}, .usa-date-picker__calendar__date--selected)`,
        2,
      );
      await page.keyboard.press("Escape");
    }
  });

  /**
   * Scenario: open each calendar of the March 6 to 15, 1995 range with the
   * keyboard.
   * Expected: each date between the range start and end has a fill that
   * differs from an ordinary date's fill by at least 3:1 in lightness, or an
   * outline with at least 3:1 contrast against it.
   */
  test(
    "[DR-V05] Dates inside the range differ from other dates in lightness or outline",
    { tags: ["DR-WITHIN-RANGE-CONTRAST"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      for (const picker of [start, end]) {
        await openCalendarByKeyboard(page, picker);
        await expectMarkedDatesStandOut(page, picker, withinRange, 8);
        await page.keyboard.press("Escape");
      }
    },
  );

  test("[DR-V05] Dates before the start date differ from enabled dates in lightness", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await openCalendarByKeyboard(page, end);
    const enabled = await solidColors(
      page.locator(dateButton(end, "1995-03-20")),
    );
    const disabled = page.locator(
      `${end.openCalendar} .usa-date-picker__calendar__date[disabled]`,
    );
    expect(await disabled.count(), "Disabled date count").toBe(8);
    for (const date of await disabled.all())
      expectLightnessDifference(
        await disabledTextColor(date, enabled.background),
        enabled.foreground,
        "Disabled and enabled date text",
      );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: set outline: none on focused calendar dates with CSS, then
   * open the end calendar of the March 6 to 15, 1995 range with the keyboard.
   * Expected: the focus paint check fails because the focused range end
   * paints no ring.
   */
  test(
    "[DR-V01] A range date without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar__date:focus { outline: none !important; }",
      });
      await openCalendarByKeyboard(page, end);
      await expect(
        expectFocusRingPainted(page, page.locator(end.focusedDate)),
      ).rejects.toThrow("Focused control must paint a focus ring");
    },
  );

  /**
   * Scenario: give the focused end field a 1px solid USWDS blue ring, then
   * Tab into it.
   * Expected: the focus paint check passes.
   */
  test(
    "[DR-V01] A visible one-pixel focus ring passes the focus paint check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await page.addStyleTag({
        content: `${end.input}:focus { outline: 1px solid #005ea2 !important; }`,
      });
      await tabTo(page, end.input);
      await expectFocusRingPainted(page, page.locator(end.input));
    },
  );

  /**
   * Scenario: give focused dates a 4px ring in the #f0f0f0 date fill, then
   * open the start calendar with the keyboard.
   * Expected: the focus paint check fails because the ring does not differ
   * from its surroundings.
   */
  test(
    "[DR-V01] A ring in the date fill color fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar__date:focus { outline: 4px solid #f0f0f0 !important; }",
      });
      await openCalendarByKeyboard(page, start);
      await expect(
        expectFocusRingPainted(page, page.locator(start.focusedDate)),
      ).rejects.toThrow("Focus ring must differ from its surroundings");
    },
  );

  /**
   * Scenario: remove the end toggle's background and mask images with CSS.
   * Expected: the symbol paint check fails because the toggle has no SVG
   * icon.
   */
  test(
    "[DR-V03] A toggle without its icon image fails the symbol paint check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await page.addStyleTag({
        content: `${end.toggle} { background-image: none !important; mask-image: none !important; }`,
      });
      await expect(
        expectCssIconPainted(page, page.locator(end.toggle)),
      ).rejects.toThrow("Icon must be a real SVG image or mask");
    },
  );

  /**
   * Scenario: replace the end toggle's icon with a calendar-sized square
   * filled light gray, rgb(221, 221, 221).
   * Expected: the icon contrast check fails because no icon pixel has 3:1
   * contrast with the page.
   */
  test(
    "[DR-V03] A light gray toggle icon fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      const icon = encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path fill="rgb(221, 221, 221)" d="M3 3h18v18H3z"/></svg>',
      );
      await page.addStyleTag({
        content: `${end.toggle} { background-image: url("data:image/svg+xml,${icon}") !important; }`,
      });
      await expect(
        expectCssIconPainted(page, page.locator(end.toggle)),
      ).rejects.toThrow("must form a visible symbol");
    },
  );

  /**
   * Scenario: keep the end field's border color but clip its top pixel row
   * with clip-path.
   * Expected: the boundary paint check fails because the top boundary is not
   * painted.
   */
  test(
    "[DR-V03] A border color with no painted stroke fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await page.addStyleTag({
        content: `${end.input} { clip-path: inset(1px 0 0 0) !important; }`,
      });
      await expect(
        expectBorderContrast(page.locator(end.input)),
      ).rejects.toThrow("must paint its top boundary");
    },
  );

  /**
   * Scenario: give focused dates a dark blue #162e51 ring and press
   * ArrowLeft to focus March 14 inside the range, then give them a light
   * blue #73b3e7 ring and press ArrowLeft to focus March 13.
   * Expected: the ring contrast check passes for the dark ring and fails for
   * the light ring against the within-range fill.
   */
  test(
    "[DR-V04] The ring contrast check accepts a dark blue ring and rejects a light blue one",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await openCalendarByKeyboard(page, end);
      const ring = (color) =>
        page.addStyleTag({
          content: `.usa-date-picker__calendar__date:focus { outline-color: ${color} !important; }`,
        });
      await ring("#162e51");
      await expectFocusRingContrastAfter(
        page,
        dateButton(end, "1995-03-14"),
        () => page.keyboard.press("ArrowLeft"),
      );
      await ring("#73b3e7");
      await expect(
        expectFocusRingContrastAfter(page, dateButton(end, "1995-03-13"), () =>
          page.keyboard.press("ArrowLeft"),
        ),
      ).rejects.toThrow("must contrast at least 3:1 with adjacent");
    },
  );

  /**
   * Scenario: recolor range dates light gray, #dfe1e2, with no outline, then
   * open the end calendar of the March 6 to 15, 1995 range with the keyboard.
   * Expected: the use of color check fails because the light gray fill barely
   * differs from the fill of ordinary dates and no outline stands in.
   */
  test(
    "[DR-V05] A range date recolored light gray without an outline fails the use of color check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await page.addStyleTag({ content: lightGrayRangeDate() });
      await openCalendarByKeyboard(page, end);
      await expect(
        expectMarkedDatesStandOut(page, end, rangeDate, 1),
      ).rejects.toThrow(
        /^1995-03-06 and ordinary date fill lightness difference [\d.]+:1 is below 3:1 and no outline stands in: \w+ edge of the boundary must contrast/,
      );
    },
  );

  /**
   * Scenario: open the end calendar with the keyboard, then scroll the page
   * back to the top in a short window, leaving the focused date below the
   * fold.
   * Expected: the in-view check rejects a focused date outside the viewport.
   */
  test(
    "[DR-V07] A focused date scrolled out of view fails the in-view check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await page.setViewportSize(shortViewport);
      await openDateRangePicker("default");
      await openCalendarByKeyboard(page, end);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(
        expectInViewAndUncovered(page.locator(":focus")),
      ).rejects.toThrow(/outside the/);
    },
  );

  /**
   * Scenario: open the end calendar with the keyboard, then cover the
   * viewport with a fixed white layer stacked above the calendar.
   * Expected: the in-view check rejects the covered focused date.
   */
  test(
    "[DR-V07] A focused date covered by other content fails the in-view check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default");
      await openCalendarByKeyboard(page, end);
      await page.addStyleTag({
        content:
          "body::after { content: ''; position: fixed; inset: 0; z-index: 10000; background: white; }",
      });
      await expect(
        expectInViewAndUncovered(page.locator(":focus")),
      ).rejects.toThrow(/covered/);
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: recolor range dates light gray, #dfe1e2, and paint a 2px dark
   * gray, #1b1b1b, inset outline inside their edges, then open the end
   * calendar of the March 6 to 15, 1995 range with the keyboard.
   * Expected: the use of color check passes, because the outline shows the
   * range dates without relying on the fill.
   */
  test(
    "[DR-V05] A range date recolored light gray with a dark outline passes the use of color check",
    { tags: ["control"] },
    async ({ page, openDateRangePicker }) => {
      await openDateRangePicker("default-date");
      await page.addStyleTag({
        content: lightGrayRangeDate(
          "box-shadow: inset 0 0 0 2px #1b1b1b !important; ",
        ),
      });
      await openCalendarByKeyboard(page, end);
      await expectMarkedDatesStandOut(page, end, rangeDate, 1);
    },
  );
});
