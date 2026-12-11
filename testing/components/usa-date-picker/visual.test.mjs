import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import {
  composite,
  contrast,
  expectBorderContrast,
  expectChoiceOutlined,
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
import { expectFocusMatches, isFocused, tabTo } from "#support/focus.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectInViewAndUncovered } from "#support/layout.mjs";
import {
  focusedChoice,
  focusedDate,
  input,
  openByKeyboard,
  openCalendar,
  selectionButton,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

const navigation = [
  ".usa-date-picker__calendar__previous-year",
  ".usa-date-picker__calendar__previous-month",
  ".usa-date-picker__calendar__next-month",
  ".usa-date-picker__calendar__next-year",
].map((selector) => `${openCalendar} ${selector}`);
const yearNavigation = [
  ".usa-date-picker__calendar__previous-year-chunk",
  ".usa-date-picker__calendar__next-year-chunk",
].map((selector) => `${openCalendar} ${selector}`);
const dateButton = (day) =>
  `${openCalendar} .usa-date-picker__calendar__date--current-month[data-day="${day}"]`;
const choice = (view, modifier = "") =>
  `${openCalendar} .usa-date-picker__calendar__${view}${modifier}`;

async function forceColors(page) {
  await page.emulateMedia({ forcedColors: "active" });
  await expectForcedColorsApplied(page);
}

/** Shift+Tab reaches each of `selectors` in turn and each shows a ring. */
async function expectRingsByShiftTab(page, selectors) {
  for (const selector of selectors) {
    await tabTo(page, selector, { key: "Shift+Tab" });
    await expectFocusRingPainted(page, page.locator(selector));
  }
}

/**
 * Tab reaches the field and toggle, Enter opens the calendar on the focused
 * date and Shift+Tab reaches the navigation and selection buttons, and each
 * control shows a focus ring.
 */
async function expectDateViewRings(page) {
  await tabTo(page, input);
  await expectFocusRingPainted(page, page.locator(input));
  await page.keyboard.press("Tab");
  await expectFocusRingPainted(page, page.locator(toggle));
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, focusedDate);
  await expectFocusRingPainted(page, page.locator(focusedDate));
  await expectRingsByShiftTab(page, [
    navigation[3],
    navigation[2],
    selectionButton("year"),
    selectionButton("month"),
    navigation[1],
    navigation[0],
  ]);
}

/**
 * The month view's focused month, then the year view's focused year and both
 * year navigation buttons, show a focus ring.
 */
async function expectChoiceRings(page) {
  await openByKeyboard(page, "month");
  await expectFocusRingPainted(page, page.locator(focusedChoice("month")));
  await page.keyboard.press("ArrowRight");
  await expectFocusRingPainted(page, page.locator(focusedChoice("month")));
  await page.keyboard.press("Enter");
  await tabTo(page, selectionButton("year"), { key: "Shift+Tab" });
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, focusedChoice("year"));
  await expectFocusRingPainted(page, page.locator(focusedChoice("year")));
  await expectRingsByShiftTab(page, [yearNavigation[1], yearNavigation[0]]);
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

/** `first` and `second` differ in lightness by at least 3:1. */
function expectLightnessDifference(first, second, description) {
  expect(
    contrast(first, second),
    `${description} lightness difference`,
  ).toBeGreaterThanOrEqual(lightnessDifferenceMinimum);
}

/**
 * The selected date, month and year each stand out from an ordinary choice by
 * a fill that differs in lightness or by an outline. ArrowRight first moves
 * focus off the selected choice, whose focus ring would otherwise pass as an
 * outline, and ArrowLeft returns it before the month view's Enter.
 */
async function expectSelectedChoicesStandOut(page) {
  await openByKeyboard(page);
  for (const view of ["date", "month", "year"]) {
    if (view !== "date") {
      await tabTo(page, selectionButton(view), { key: "Shift+Tab" });
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, focusedChoice(view));
    }
    const selected = page.locator(choice(view, "--selected"));
    expect(await selected.count(), `Selected ${view} count`).toBe(1);
    await page.keyboard.press("ArrowRight");
    expect(
      await isFocused(selected),
      `Selected ${view} focus after ArrowRight`,
    ).toBe(false);
    const ordinary = page
      .locator(
        `${choice(view)}:not(.usa-date-picker__calendar__${view}--selected, [disabled])`,
      )
      .first();
    await expectChoiceStandsOut(
      page,
      selected,
      (await solidColors(ordinary)).background,
      `Selected ${view} and ordinary ${view} fill`,
    );
    await page.keyboard.press("ArrowLeft");
    expect(
      await isFocused(selected),
      `Selected ${view} focus after ArrowLeft`,
    ).toBe(true);
    if (view === "month") {
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, focusedDate);
    }
  }
}

/**
 * A style rule recoloring the selected date the date range picker's
 * within-range light blue, plus `declarations`.
 */
const lightBlueSelectedDate = (declarations = "") =>
  `.usa-date-picker__calendar__date--selected { background-color: #cfe8ff !important; color: #1b1b1b !important; ${declarations}}`;

/** Viewport short enough that the open calendar runs past its bottom. */
const shortViewport = { ...desktopContext.viewport, height: 400 };
/** Tab presses that visit every calendar control and wrap past the first. */
const calendarTabStops = 9;

/**
 * Tab into the field and to the toggle, open the calendar with Enter, Tab
 * through every calendar control and close it with Escape, and each focused
 * control stays in view and uncovered.
 */
async function expectEachFocusStopInView(page) {
  await tabTo(page, input);
  await expectInViewAndUncovered(page.locator(":focus"));
  await page.keyboard.press("Tab");
  await expectInViewAndUncovered(page.locator(":focus"));
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, focusedDate);
  await expectInViewAndUncovered(page.locator(":focus"));
  for (let stop = 0; stop < calendarTabStops; stop += 1) {
    await page.keyboard.press("Tab");
    await expectInViewAndUncovered(page.locator(":focus"));
  }
  await page.keyboard.press("Escape");
  await expectFocusMatches(page, input);
  await expectInViewAndUncovered(page.locator(":focus"));
}

describe("default variant", () => {
  test("[DP-V01] The field, toggle and date view controls show keyboard focus", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectDateViewRings(page);
  });

  test("[DP-V01] The month and year choices and year navigation show keyboard focus", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectChoiceRings(page);
  });

  test("[DP-V02] Field and calendar text has at least 4.5:1 contrast in every view", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectTextContrast(page.locator("#appointment-date-label"));
    await expectTextContrast(page.locator("#appointment-date-hint"));
    await openByKeyboard(page);
    for (const selector of [selectionButton("month"), selectionButton("year")])
      await expectTextContrast(page.locator(`${openCalendar} ${selector}`));
    await expectEachTextContrast(page.locator(`${openCalendar} th`), {
      minimumCount: 7,
    });
    await expectEachTextContrast(
      page.locator(choice("date", ":not([disabled])")),
      { minimumCount: 35 },
    );
    await tabTo(page, selectionButton("month"), { key: "Shift+Tab" });
    await page.keyboard.press("Enter");
    await expectEachTextContrast(page.locator(choice("month")), {
      minimumCount: 12,
    });
    await page.keyboard.press("Enter");
    await tabTo(page, selectionButton("year"), { key: "Shift+Tab" });
    await page.keyboard.press("Enter");
    await expectEachTextContrast(page.locator(choice("year")), {
      minimumCount: 12,
    });
    await page.keyboard.press("Escape");
    await expectFocusMatches(page, input);
    await page.keyboard.type("06/16/2026");
    await expectTextContrast(page.locator(input), { state: "entered value" });
  });

  test("[DP-V03] The field border, toggle icon and calendar navigation icons have at least 3:1 contrast", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectBorderContrast(page.locator(input));
    await expectCssIconPainted(page, page.locator(toggle));
    await openByKeyboard(page);
    for (const selector of navigation)
      await expectCssIconPainted(page, page.locator(selector));
    await tabTo(page, selectionButton("year"), { key: "Shift+Tab" });
    await page.keyboard.press("Enter");
    await expectFocusMatches(page, focusedChoice("year"));
    for (const selector of yearNavigation)
      await expectCssIconPainted(page, page.locator(selector));
  });

  /**
   * Scenario: open the June 2026 calendar with the keyboard, press
   * ArrowRight to focus June 16, Shift+Tab to the next-year button, then
   * open the month view and press ArrowRight to focus July.
   * Expected: each focus ring has at least 3:1 contrast with every prevalent
   * color beside it, inside and outside the ring.
   */
  test(
    "[DP-V04] Calendar focus rings have at least 3:1 contrast with adjacent colors",
    { tags: ["DP-CALENDAR-FOCUS-CONTRAST"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await openByKeyboard(page);
      await expectFocusRingContrastAfter(page, dateButton(16), () =>
        page.keyboard.press("ArrowRight"),
      );
      await expectFocusRingContrastAfter(page, navigation[3], () =>
        tabTo(page, navigation[3], { key: "Shift+Tab" }),
      );
      await tabTo(page, selectionButton("month"), { key: "Shift+Tab" });
      await page.keyboard.press("Enter");
      await expectFocusRingContrastAfter(
        page,
        `${choice("month")}[data-value="6"]`,
        () => page.keyboard.press("ArrowRight"),
      );
    },
  );

  /**
   * Scenario: give focused dates a dark blue #162e51 ring, press ArrowRight
   * to focus June 16, then give them a light blue #73b3e7 ring and press
   * ArrowRight to focus June 17.
   * Expected: the ring contrast check passes for the dark ring and fails for
   * the light ring against the gray date fill.
   */
  test(
    "[DP-V04] The ring contrast check accepts a dark blue ring and rejects a light blue one",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await openByKeyboard(page);
      const ring = (color) =>
        page.addStyleTag({
          content: `.usa-date-picker__calendar__date:focus { outline-color: ${color} !important; }`,
        });
      await ring("#162e51");
      await expectFocusRingContrastAfter(page, dateButton(16), () =>
        page.keyboard.press("ArrowRight"),
      );
      await ring("#73b3e7");
      await expect(
        expectFocusRingContrastAfter(page, dateButton(17), () =>
          page.keyboard.press("ArrowRight"),
        ),
      ).rejects.toThrow("must contrast at least 3:1 with adjacent");
    },
  );

  /**
   * Scenario: open the calendar on June 2026 with the keyboard and compare
   * the text color of the first May and July dates with June 16.
   * Expected: each adjacent-month date differs from the current-month date
   * by at least 3:1 in lightness.
   */
  test(
    "[DP-V05] Dates from adjacent months differ from current-month dates in lightness",
    { tags: ["DP-ADJACENT-MONTH-CONTRAST"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await openByKeyboard(page);
      const current = await solidColors(page.locator(dateButton(16)));
      for (const selector of [
        `${openCalendar} .usa-date-picker__calendar__date--previous-month`,
        `${openCalendar} .usa-date-picker__calendar__date--next-month`,
      ])
        expectLightnessDifference(
          (await solidColors(page.locator(selector).first())).foreground,
          current.foreground,
          "Adjacent-month and current-month date text",
        );
    },
  );

  /**
   * Scenario: set outline: none on focused calendar dates with CSS, then open
   * the calendar with the keyboard.
   * Expected: the focus paint check fails because the focused date paints no
   * ring.
   */
  test(
    "[DP-V01] A date without a focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar__date:focus { outline: none !important; }",
      });
      await openByKeyboard(page);
      await expect(
        expectFocusRingPainted(page, page.locator(focusedDate)),
      ).rejects.toThrow("Focused control must paint a focus ring");
    },
  );

  /**
   * Scenario: give the focused field a 1px solid USWDS blue ring, then Tab
   * into it.
   * Expected: the focus paint check passes.
   */
  test(
    "[DP-V01] A visible one-pixel focus ring passes the focus paint check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page.addStyleTag({
        content: `${input}:focus { outline: 1px solid #005ea2 !important; }`,
      });
      await tabTo(page, input);
      await expectFocusRingPainted(page, page.locator(input));
    },
  );

  /**
   * Scenario: give focused dates a 4px ring in the #f0f0f0 date fill, then
   * open the calendar with the keyboard.
   * Expected: the focus paint check fails because the ring does not differ
   * from its surroundings.
   */
  test(
    "[DP-V01] A ring in the date fill color fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar__date:focus { outline: 4px solid #f0f0f0 !important; }",
      });
      await openByKeyboard(page);
      await expect(
        expectFocusRingPainted(page, page.locator(focusedDate)),
      ).rejects.toThrow("Focus ring must differ from its surroundings");
    },
  );

  /**
   * Scenario: remove the toggle's background and mask images with CSS.
   * Expected: the symbol paint check fails because the toggle has no SVG
   * icon.
   */
  test(
    "[DP-V03] A toggle without its icon image fails the symbol paint check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page.addStyleTag({
        content: `${toggle} { background-image: none !important; mask-image: none !important; }`,
      });
      await expect(
        expectCssIconPainted(page, page.locator(toggle)),
      ).rejects.toThrow("Icon must be a real SVG image or mask");
    },
  );

  /**
   * Scenario: replace the toggle's icon with a calendar-sized square filled
   * light gray, rgb(221, 221, 221).
   * Expected: the icon contrast check fails because no icon pixel has 3:1
   * contrast with the page.
   */
  test(
    "[DP-V03] A light gray toggle icon fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      const icon = encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path fill="rgb(221, 221, 221)" d="M3 3h18v18H3z"/></svg>',
      );
      await page.addStyleTag({
        content: `${toggle} { background-image: url("data:image/svg+xml,${icon}") !important; }`,
      });
      await expect(
        expectCssIconPainted(page, page.locator(toggle)),
      ).rejects.toThrow("must form a visible symbol");
    },
  );

  /**
   * Scenario: keep the field's border color but clip its top pixel row with
   * clip-path.
   * Expected: the boundary paint check fails because the top boundary is not
   * painted.
   */
  test(
    "[DP-V03] A border color with no painted stroke fails the boundary paint check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await page.addStyleTag({
        content: `${input} { clip-path: inset(1px 0 0 0) !important; }`,
      });
      await expect(expectBorderContrast(page.locator(input))).rejects.toThrow(
        "must paint its top boundary",
      );
    },
  );

  /**
   * Scenario: emulate forced colors, then check the toggle icon, open the
   * calendar with the keyboard and check the four navigation icons.
   * Expected: each icon, painted through its mask in system colors, forms a
   * visible symbol with at least 3:1 contrast.
   */
  test(
    "[DP-V06] Forced colors keep the toggle and navigation icons painted",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openDatePicker }) => {
      await forceColors(page);
      await openDatePicker("default");
      await expectCssIconPainted(page, page.locator(toggle));
      await openByKeyboard(page);
      for (const selector of navigation)
        await expectCssIconPainted(page, page.locator(selector));
    },
  );

  /**
   * Scenario: emulate forced colors, Tab into the field, Tab to the toggle
   * and open the calendar with Enter, then open the month view and the year
   * view.
   * Expected: the field, the focused date, month and year and the month and
   * year selection buttons each show a painted focus ring.
   */
  test(
    "[DP-V08] Forced colors keep keyboard focus visible on the field and calendar choices",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openDatePicker }) => {
      await forceColors(page);
      await openDatePicker("default");
      await tabTo(page, input);
      await expectFocusRingPainted(page, page.locator(input));
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, focusedDate);
      await expectFocusRingPainted(page, page.locator(focusedDate));
      for (const view of ["month", "year"]) {
        await tabTo(page, selectionButton(view), { key: "Shift+Tab" });
        await expectFocusRingPainted(page, page.locator(selectionButton(view)));
        await page.keyboard.press("Enter");
        await expectFocusRingPainted(page, page.locator(focusedChoice(view)));
        await page.keyboard.press("Enter");
        await expectFocusMatches(page, focusedDate);
      }
    },
  );

  /**
   * Scenario: emulate forced colors, Tab to the toggle, open the calendar
   * with Enter, then Shift+Tab to each of the four navigation buttons.
   * Expected: the toggle and each navigation button show a painted focus
   * ring.
   */
  test(
    "[DP-V08] Forced colors keep keyboard focus visible on the toggle and navigation buttons",
    { tags: ["DP-ICON-FOCUS-CLIPPED-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openDatePicker }) => {
      await forceColors(page);
      await openDatePicker("default");
      await tabTo(page, toggle);
      await expectFocusRingPainted(page, page.locator(toggle));
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, focusedDate);
      await expectRingsByShiftTab(page, [...navigation].reverse());
    },
  );

  test("[DP-V07] Each focus stop in the field and open calendar stays in view and uncovered", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    await expectEachFocusStopInView(page);
  });

  test("[DP-V07] Each focus stop stays in view and uncovered in a short window", async ({
    page,
    openDatePicker,
  }) => {
    await page.setViewportSize(shortViewport);
    await openDatePicker("default");
    await expectEachFocusStopInView(page);
  });

  /**
   * Scenario: open the calendar with the keyboard, then scroll the page back
   * to the top in a short window, leaving the focused date below the fold.
   * Expected: the in-view check rejects a focused date outside the viewport.
   */
  test(
    "[DP-V07] A focused date scrolled out of view fails the in-view check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await page.setViewportSize(shortViewport);
      await openDatePicker("default");
      await openByKeyboard(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(
        expectInViewAndUncovered(page.locator(":focus")),
      ).rejects.toThrow(/outside the/);
    },
  );

  /**
   * Scenario: open the calendar with the keyboard, then cover the viewport
   * with a fixed white layer stacked above the calendar.
   * Expected: the in-view check rejects the covered focused date.
   */
  test(
    "[DP-V07] A focused date covered by other content fails the in-view check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default");
      await openByKeyboard(page);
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

describe("default-date variant", () => {
  test("[DP-V01] The selected date shows keyboard focus", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await openByKeyboard(page);
    const selected = page.locator(choice("date", "--selected"));
    expect(await isFocused(selected), "The selected date must have focus").toBe(
      true,
    );
    await expectFocusRingPainted(page, selected);
  });

  test("[DP-V02] Selected date, month and year text has at least 4.5:1 contrast", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await openByKeyboard(page);
    await expectTextContrast(page.locator(choice("date", "--selected")), {
      state: "selected",
    });
    for (const view of ["month", "year"]) {
      await tabTo(page, selectionButton(view), { key: "Shift+Tab" });
      await page.keyboard.press("Enter");
      await expectTextContrast(page.locator(choice(view, "--selected")), {
        state: "selected",
      });
      await page.keyboard.press("Enter");
      await expectFocusMatches(page, focusedDate);
    }
  });

  test("[DP-V05] Selected dates, months and years differ from other choices in lightness or outline", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await expectSelectedChoicesStandOut(page);
  });

  /**
   * Scenario: recolor the selected date light blue, #cfe8ff, the within-range
   * fill of the date range picker, with no outline, then open the calendar
   * with the keyboard.
   * Expected: the use of color check fails because the light blue fill barely
   * differs from the fill of the other dates and no outline stands in.
   */
  test(
    "[DP-V05] A selected date recolored light blue without an outline fails the use of color check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default-date");
      await page.addStyleTag({ content: lightBlueSelectedDate() });
      await expect(expectSelectedChoicesStandOut(page)).rejects.toThrow(
        /^Selected date and ordinary date fill lightness difference [\d.]+:1 is below 3:1 and no outline stands in: \w+ edge of the boundary must contrast/,
      );
    },
  );

  /**
   * Scenario: recolor the selected date light blue, #cfe8ff, and paint a 2px
   * dark gray, #1b1b1b, inset outline inside its edges, then open the calendar
   * with the keyboard.
   * Expected: the use of color check passes, because the outline shows the
   * selection without relying on the fill.
   */
  test(
    "[DP-V05] A selected date recolored light blue with a dark outline passes the use of color check",
    { tags: ["control"] },
    async ({ page, openDatePicker }) => {
      await openDatePicker("default-date");
      await page.addStyleTag({
        content: lightBlueSelectedDate(
          "box-shadow: inset 0 0 0 2px #1b1b1b !important; ",
        ),
      });
      await expectSelectedChoicesStandOut(page);
    },
  );

  /**
   * Scenario: emulate forced colors, open the March 1995 calendar with the
   * keyboard and screenshot the selected March 6.
   * Expected: a boundary with at least 3:1 contrast against the date's own
   * fill runs along all four sides, so the selection shows without color.
   */
  test(
    "[DP-V06] Forced colors keep the selected date outlined",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openDatePicker }) => {
      await forceColors(page);
      await openDatePicker("default-date");
      await openByKeyboard(page);
      await page.keyboard.press("ArrowRight");
      await expectChoiceOutlined(
        page,
        page.locator(choice("date", "--selected")),
      );
    },
  );
});

describe("restricted-date variant", () => {
  test("[DP-V05] Disabled dates differ from enabled dates in lightness", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("restricted-date");
    await openByKeyboard(page);
    const enabled = await solidColors(page.locator(dateButton(10)));
    const disabled = page.locator(
      `${openCalendar} .usa-date-picker__calendar__date[disabled]`,
    );
    expect(await disabled.count(), "Disabled date count").toBe(25);
    for (const date of await disabled.all())
      expectLightnessDifference(
        await disabledTextColor(date, enabled.background),
        enabled.foreground,
        "Disabled and enabled date text",
      );
  });
});
