import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-date-range-picker/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { activeMatches, tabTo } from "#support/focus.mjs";
import { expectTextUnclipped, narrowViewport } from "#support/layout.mjs";
import { forRow } from "#support/rows.mjs";
import { resizeFactors, withPage } from "#support/zoom/driver.mjs";
import { expectCalendarViewFits } from "#components/usa-date-picker/fit.mjs";
import {
  focusedChoice,
  formatted,
  openCalendar,
  selectionButton,
} from "#components/usa-date-picker/calendar.mjs";
import { dateButtons } from "#components/usa-date-picker/zoom.mjs";
import { expectFieldsFit } from "#components/usa-date-range-picker/fit.mjs";
import {
  expectActualZoom,
  openZoomedDateRangePicker,
} from "#components/usa-date-range-picker/zoom.mjs";
import { end, start } from "#components/usa-date-range-picker/range.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * The start date ArrowLeft reaches from the date the start calendar opens
 * on, the end date ArrowRight then reaches from the date the end calendar
 * opens on, and an end date typed afterward.
 */
const dates = {
  default: ["2026-06-14", "2026-06-15", "2026-06-30"],
  "default-date": ["1995-03-05", "1995-03-16", "1995-03-31"],
  "restricted-date": ["1995-03-14", "1995-03-15", "1995-03-14"],
};

/**
 * Opens the calendar of `picker` with Space from its toggle, checks every
 * view fits, commits the date `key` reaches with Enter and expects `selected`
 * in the field.
 */
async function chooseAtZoom(page, picker, key, selected) {
  await page.keyboard.press("Space");
  expect(
    await page.locator(picker.openCalendar).count(),
    `Open ${picker.side} calendar count`,
  ).toBe(1);
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    1,
  );
  await expectCalendarViewFits(page, "date");
  for (const view of ["month", "year"]) {
    await tabTo(page, `${picker.openCalendar} ${selectionButton(view)}`, {
      key: "Shift+Tab",
    });
    await page.keyboard.press("Space");
    expect(
      await activeMatches(page, `${picker.root} ${focusedChoice(view)}`),
      `Focus on the focused ${view} after opening the ${picker.side} ${view} view`,
    ).toBe(true);
    await expectCalendarViewFits(page, view);
    await page.keyboard.press("Enter");
    await expectCalendarViewFits(page, "date");
  }
  expect(
    await activeMatches(page, picker.focusedDate),
    `Focus on the ${picker.side} focused date after the views`,
  ).toBe(true);
  await page.keyboard.press(key);
  expect(
    await page.locator(picker.focusedDate).getAttribute("data-value"),
    `${picker.side} focused date after ${key}`,
  ).toBe(selected);
  await page.keyboard.press("Enter");
  expect(
    await page.locator(openCalendar).count(),
    "Open calendar count after Enter",
  ).toBe(0);
  expect(
    await page.locator(picker.input).inputValue(),
    `${picker.side} field value`,
  ).toBe(formatted(selected));
  expect(
    await page.locator(picker.internal).inputValue(),
    `${picker.side} submitted value`,
  ).toBe(selected);
  expect(
    await activeMatches(page, picker.input),
    `Focus on the ${picker.side} field after Enter`,
  ).toBe(true);
  await expectFieldsFit(page);
}

/**
 * Chooses a start date and then an end date with the keyboard, checking
 * every calendar view fits, then types a new end date into its field.
 */
async function exerciseAtZoom(page, [startDate, endDate, typedEnd]) {
  await expectFieldsFit(page);
  await page.keyboard.press("Tab");
  expect(
    await activeMatches(page, "#before-date-range-picker"),
    "Focus on the sentinel after Tab 1",
  ).toBe(true);
  await page.keyboard.press("Tab");
  expect(
    await activeMatches(page, start.input),
    "Focus on the start field after Tab 2",
  ).toBe(true);
  await page.keyboard.press("Tab");
  expect(
    await activeMatches(page, start.toggle),
    "Focus on the start toggle after Tab 3",
  ).toBe(true);
  await chooseAtZoom(page, start, "ArrowLeft", startDate);
  await tabTo(page, end.toggle);
  await chooseAtZoom(page, end, "ArrowRight", endDate);
  // The text field is the alternative to the two-dimensional grid.
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(formatted(typedEnd));
  await page.keyboard.press("Tab");
  expect(
    await activeMatches(page, end.toggle),
    "Focus on the end toggle after typing",
  ).toBe(true);
  expect(
    await page.locator(end.input).inputValue(),
    "Typed end field value",
  ).toBe(formatted(typedEnd));
  expect(
    await page.locator(end.internal).inputValue(),
    "Typed end submitted value",
  ).toBe(typedEnd);
  expect(
    await page.locator(start.internal).inputValue(),
    "Start submitted value after typing the end date",
  ).toBe(startDate);
  await expectFieldsFit(page);
}

/** Each factor gets a fresh browser profile zoomed to that factor. */
async function expectUsableAtZoom(variant, factors) {
  const { url } = server;
  for (const factor of factors)
    await forRow(`${factor * 100}%`, async () => {
      const zoomed = await openZoomedDateRangePicker(url, {
        variant,
        factor,
      });
      try {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await exerciseAtZoom(zoomed.page, dates[variant]);
        await expectActualZoom(zoomed, factor);
      } finally {
        await zoomed.close();
      }
    });
}

describe("default variant opened on June 15, 2026", () => {
  test("[DR-Z01] Both fields and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default", resizeFactors);
  });

  test("[DR-Z02] Both fields and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("default", [4]);
  });
});

describe("default-date variant with a range of March 6 through 15, 1995", () => {
  test("[DR-Z01] Both fields and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default-date", resizeFactors);
  });

  test("[DR-Z02] Both fields and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("default-date", [4]);
  });
});

describe("restricted-date variant limited to March 6 through 15, 1995", () => {
  test("[DR-Z01] Both fields and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("restricted-date", resizeFactors);
  });

  test("[DR-Z02] Both fields and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("restricted-date", [4]);
  });
});

/** One field of the range as the fields fit check reads it. */
const fieldMarkup = (
  side,
) => `<div class="usa-date-range-picker__range-${side}">
  <label id="event-date-${side}-label">Event ${side} date</label>
  <div id="event-date-${side}-hint">mm/dd/yyyy</div>
  <input id="event-date-${side}" class="usa-date-picker__external-input" value="06/15/2026">
  <button class="usa-date-picker__button">Toggle calendar</button>
</div>`;

describe("negative controls", () => {
  /**
   * Scenario: an 18px box with hidden overflow clips the end hint text and a
   * calendar date button.
   * Expected: the text fit check rejects the hint and the date.
   */
  test(
    "[DR-Z01] A clipped hint or calendar date fails the text fit check",
    { tags: ["control"] },
    async () => {
      await withPage(null, async (page) => {
        await page.setContent(`<style>.clipped{width:18px;overflow:hidden;white-space:nowrap}</style>
          <div id="event-date-end-hint" class="clipped">mm/dd/yyyy</div>
          <button class="usa-date-picker__calendar__date clipped">31</button>`);
        await expect(
          expectTextUnclipped(page, "#event-date-end-hint"),
        ).rejects.toThrow(
          "#event-date-end-hint must have no clipped or hidden text",
        );
        await expect(
          expectTextUnclipped(page, ".usa-date-picker__calendar__date"),
        ).rejects.toThrow(
          ".usa-date-picker__calendar__date must have no clipped or hidden text",
        );
      });
    },
  );

  /**
   * Scenario: a copy of both fields sits in a 300px main region in a 320px
   * viewport, then the region widens to 600px.
   * Expected: the field fit check accepts the first page and rejects the
   * second.
   */
  test(
    "[DR-Z02] The field fit check accepts both fields in a 320px viewport and rejects a 600px main region",
    { tags: ["control"] },
    async () => {
      await withPage(narrowViewport, async (page) => {
        await page.setContent(`<style>main{width:300px}</style><main>
          <h1>Date range picker test</h1><button id="before-date-range-picker">Before date range pickers</button>
          ${fieldMarkup("start")}${fieldMarkup("end")}
          <button id="after-date-range-picker">After date range pickers</button>
        </main>`);
        await expectFieldsFit(page);
        await page.addStyleTag({ content: "main{width:600px!important}" });
        await expect(expectFieldsFit(page)).rejects.toThrow(
          "Fields and surrounding text must fit the zoomed viewport",
        );
      });
    },
  );

  /**
   * Scenario: a 280px calendar sits 8px from the left of a 320px viewport,
   * then moves 360px from the left.
   * Expected: the view fit check accepts the first position and rejects the
   * second.
   */
  test(
    "[DR-Z02] The view fit check accepts a fitting calendar and rejects it moved offscreen",
    { tags: ["control"] },
    async () => {
      await withPage(narrowViewport, async (page) => {
        await page.setContent(`<style>
          .usa-date-picker__calendar{position:absolute;left:8px;top:8px;width:280px}
        </style><div class="usa-date-picker__calendar">
          <button class="usa-date-picker__calendar__month-selection">June</button>
          <button class="usa-date-picker__calendar__year-selection">2026</button>
          <div>${dateButtons}</div>
        </div>`);
        await expectCalendarViewFits(page, "date");
        await page.addStyleTag({
          content: ".usa-date-picker__calendar{left:360px!important}",
        });
        await expect(expectCalendarViewFits(page, "date")).rejects.toThrow(
          "Calendar controls must be horizontally reachable",
        );
      });
    },
  );

  /**
   * Scenario: a 560px row of date buttons sits in a 240px region that scrolls
   * horizontally, then the region hides its overflow.
   * Expected: the view fit check accepts the scrollable grid and rejects the
   * clipped one.
   */
  test(
    "[DR-Z02] The view fit check accepts a scrollable wide date grid and rejects it clipped",
    { tags: ["control"] },
    async () => {
      await withPage(narrowViewport, async (page) => {
        await page.setContent(`<style>
          .usa-date-picker__calendar{position:absolute;left:8px;top:8px;width:280px}
          .grid{width:240px;overflow-x:auto}
          .grid-row{display:flex;width:560px}
          .grid-row button{flex:0 0 20px;padding:0}
        </style><div class="usa-date-picker__calendar">
          <button class="usa-date-picker__calendar__month-selection">June</button>
          <button class="usa-date-picker__calendar__year-selection">2026</button>
          <div class="grid"><div class="grid-row">${dateButtons}</div></div>
        </div>`);
        await expectCalendarViewFits(page, "date");
        await page.locator(".grid").evaluate((element) => {
          element.style.overflowX = "hidden";
          element.scrollLeft = 0;
        });
        await expect(expectCalendarViewFits(page, "date")).rejects.toThrow(
          "Calendar controls must be horizontally reachable",
        );
      });
    },
  );
});
