import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-date-picker/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { activeMatches, tabTo } from "#support/focus.mjs";
import { expectTextUnclipped, narrowViewport } from "#support/layout.mjs";
import { forRow } from "#support/rows.mjs";
import { resizeFactors, withPage } from "#support/zoom/driver.mjs";
import {
  expectCalendarViewFits,
  expectFieldContentFits,
} from "#components/usa-date-picker/fit.mjs";
import {
  dateButtons,
  expectActualZoom,
  openZoomedDatePicker,
} from "#components/usa-date-picker/zoom.mjs";
import {
  calendar,
  focusedChoice,
  focusedDate,
  formatted,
  input,
  internal,
  openCalendar,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * The date each variant or configuration opens on, and the date ArrowLeft
 * then reaches.
 */
const dates = {
  default: ["2026-06-15", "2026-06-14"],
  "default-date": ["1995-03-06", "1995-03-05"],
  "range-date": ["2026-06-15", "2026-06-14"],
  "restricted-date": ["1995-03-15", "1995-03-14"],
  "leap-boundary": ["2024-02-28", "2024-02-27"],
  "year-boundary": ["2026-12-31", "2026-12-30"],
  "month-end": ["2026-01-31", "2026-01-30"],
  "leap-day": ["2024-02-29", "2024-02-28"],
  "year-window-bounds": ["2026-06-15", "2026-06-14"],
};

/**
 * Opens every view by keyboard, checking each fits, selects `selected` with
 * ArrowLeft and Enter, then types `initial` back into the field.
 */
async function exerciseAtZoom(page, initial, selected) {
  await expectFieldContentFits(page);
  await page.keyboard.press("Tab");
  expect(
    await activeMatches(page, "#before-date-picker"),
    "Focus on the sentinel after Tab 1",
  ).toBe(true);
  await page.keyboard.press("Tab");
  expect(
    await activeMatches(page, input),
    "Focus on the field after Tab 2",
  ).toBe(true);
  await page.keyboard.press("Tab");
  expect(
    await activeMatches(page, toggle),
    "Focus on the toggle after Tab 3",
  ).toBe(true);
  await page.keyboard.press("Space");
  expect(
    await page.locator(openCalendar).count(),
    "Open calendar count after Space",
  ).toBe(1);
  await expectCalendarViewFits(page, "date");
  for (const view of ["month", "year"]) {
    await tabTo(page, `.usa-date-picker__calendar__${view}-selection`, {
      key: "Shift+Tab",
    });
    await page.keyboard.press("Space");
    expect(
      await activeMatches(page, focusedChoice(view)),
      `Focus on the focused ${view} after opening the ${view} view`,
    ).toBe(true);
    await expectCalendarViewFits(page, view);
    await page.keyboard.press("Enter");
    await expectCalendarViewFits(page, "date");
  }
  expect(
    await activeMatches(page, focusedDate),
    "Focus on the focused date after the views",
  ).toBe(true);
  await page.keyboard.press("ArrowLeft");
  expect(
    await page.locator(focusedDate).getAttribute("data-value"),
    "Focused date after ArrowLeft",
  ).toBe(selected);
  await page.keyboard.press("Enter");
  expect(
    await page.locator(`${calendar}[hidden]`).count(),
    "Closed calendar count after Enter",
  ).toBe(1);
  expect(await page.locator(input).inputValue(), "Field value").toBe(
    formatted(selected),
  );
  expect(await page.locator(internal).inputValue(), "Submitted value").toBe(
    selected,
  );
  await expectFieldContentFits(page);
  // The text field is the alternative to the two-dimensional grid.
  expect(
    await activeMatches(page, input),
    "Focus on the field after Enter",
  ).toBe(true);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type(formatted(initial));
  await page.keyboard.press("Tab");
  expect(await page.locator(input).inputValue(), "Typed field value").toBe(
    formatted(initial),
  );
  expect(
    await page.locator(internal).inputValue(),
    "Typed submitted value",
  ).toBe(initial);
  await expectFieldContentFits(page);
}

/** Each factor gets a fresh browser profile zoomed to that factor. */
async function expectUsableAtZoom(variant, factors) {
  const [initial, selected] = dates[variant];
  const { url } = server;
  for (const factor of factors)
    await forRow(`${factor * 100}%`, async () => {
      const zoomed = await openZoomedDatePicker(url, {
        variant,
        factor,
      });
      try {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await exerciseAtZoom(zoomed.page, initial, selected);
        await expectActualZoom(zoomed, factor);
      } finally {
        await zoomed.close();
      }
    });
}

describe("default variant opened on June 15, 2026", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("default", [4]);
  });
});

describe("default-date variant opened on March 6, 1995", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("default-date", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("default-date", [4]);
  });
});

describe("range-date variant with a range date of January 7, 2022", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("range-date", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("range-date", [4]);
  });
});

describe("restricted-date variant limited to March 6 through 15, 1995", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("restricted-date", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("restricted-date", [4]);
  });
});

describe("leap-boundary configuration opened on February 28, 2024", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("leap-boundary", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("leap-boundary", [4]);
  });
});

describe("year-boundary configuration opened on December 31, 2026", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("year-boundary", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("year-boundary", [4]);
  });
});

describe("month-end configuration opened on January 31, 2026", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("month-end", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("month-end", [4]);
  });
});

describe("leap-day configuration opened on February 29, 2024", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("leap-day", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("leap-day", [4]);
  });
});

describe("year-window-bounds configuration limited to 2010 through 2038", () => {
  test("[DP-Z01] The field and calendar views fit and keyboard entry works from 125% to 200% zoom", async () => {
    await expectUsableAtZoom("year-window-bounds", resizeFactors);
  });

  test("[DP-Z02] The field and calendar views fit and keyboard entry works at 400% zoom", async () => {
    await expectUsableAtZoom("year-window-bounds", [4]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: an 18px box with hidden overflow clips the hint text and a
   * calendar date button.
   * Expected: the text fit check rejects the hint and the date.
   */
  test(
    "[DP-Z01] A clipped hint or calendar date fails the text fit check",
    { tags: ["control"] },
    async () => {
      await withPage(null, async (page) => {
        await page.setContent(`<style>.clipped{width:18px;overflow:hidden;white-space:nowrap}</style>
          <div id="appointment-date-hint" class="clipped">mm/dd/yyyy</div>
          <button class="usa-date-picker__calendar__date clipped">31</button>`);
        await expect(
          expectTextUnclipped(page, "#appointment-date-hint"),
        ).rejects.toThrow(
          "#appointment-date-hint must have no clipped or hidden text",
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
   * Scenario: a copy of the field markup sits in a 600px main region in a
   * 320px viewport.
   * Expected: the field fit check rejects it.
   */
  test(
    "[DP-Z02] A 600px main region in a 320px viewport fails the field fit check",
    { tags: ["control"] },
    async () => {
      await withPage(narrowViewport, async (page) => {
        await page.setContent(`<main style="width:600px">
          <h1>Date picker test</h1><button id="before-date-picker">Before date picker</button>
          <label id="appointment-date-label">Appointment date</label>
          <div id="appointment-date-hint">mm/dd/yyyy</div>
          <input class="usa-date-picker__external-input" value="06/15/2026">
          <button class="usa-date-picker__button">Toggle calendar</button>
          <button id="after-date-picker">After date picker</button>
        </main>`);
        await expect(expectFieldContentFits(page)).rejects.toThrow(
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
    "[DP-Z02] The view fit check accepts a fitting calendar and rejects it moved offscreen",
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
    "[DP-Z02] The view fit check accepts a scrollable wide date grid and rejects it clipped",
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
