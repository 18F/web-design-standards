import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import { expectFocusMatches } from "#support/focus.mjs";
import {
  end,
  openCalendarByKeyboard,
  start,
} from "#components/usa-date-range-picker/range.mjs";

const keyboardHelp =
  "You can navigate by day using left and right arrows. Weeks by using up and down arrows. Months by using page up and page down keys. Years by using shift plus page up and shift plus page down. Home and end keys navigate to the beginning and end of a week";

/** Each picker's status region is exposed with its role and live updates. */
async function expectExposedStatus(page) {
  for (const picker of [start, end]) {
    const region = page.locator(picker.status);
    expect(await region.count(), `${picker.side} status region count`).toBe(1);
    expect(
      await region.getAttribute("role"),
      `${picker.side} status region role`,
    ).toBe("status");
    expect(
      await region.getAttribute("aria-live"),
      `${picker.side} status region aria-live`,
    ).not.toBe("off");
  }
  expect(
    await page
      .locator("#date-range-picker-example")
      .getByRole("status")
      .count(),
    "Exposed status region count",
  ).toBe(2);
}

/**
 * Presses each step's keys and expects its message in the status region of
 * the step's picker and silence in the other picker's region, both regions
 * being the elements that existed before the first key, with focus on the
 * step's control rather than a region.
 */
async function expectStatusSteps(page, steps) {
  await expectExposedStatus(page);
  const originals = await Promise.all(
    [start, end].map((picker) => page.locator(picker.status).elementHandle()),
  );
  try {
    for (const { picker, keys, message, focus } of steps) {
      await keys();
      await expectExposedStatus(page);
      for (const [index, regionOf] of [start, end].entries()) {
        const original = originals[index];
        expect(
          await page
            .locator(regionOf.status)
            .evaluate((element, first) => element === first, original),
          `The ${regionOf.side} status region must be the original element`,
        ).toBe(true);
        expect(
          (await original.textContent()).trim(),
          `${regionOf.side} status message`,
        ).toBe(regionOf === picker ? message : "");
      }
      await expectFocusMatches(page, focus);
    }
  } finally {
    await Promise.all(originals.map((original) => original.dispose()));
  }
}

const press = (page, key) => () => page.keyboard.press(key);

/**
 * Applies `defect` to the end status region and expects the status region
 * check to fail with the `failure` message the defect breaks.
 */
async function breakStatus(page, openDateRangePicker, defect, failure) {
  await openDateRangePicker("default");
  await openCalendarByKeyboard(page, end);
  await expectExposedStatus(page);
  const region = page.locator(end.status);
  expect((await region.textContent()).trim(), "end status message").toBe(
    keyboardHelp,
  );
  await region.evaluate(defect);
  await expect(expectExposedStatus(page)).rejects.toThrow(failure);
}

describe("default variant", () => {
  test("[DR-L01] Each calendar announces help and months in its own status region without taking focus", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default");
    await expectStatusSteps(page, [
      {
        picker: start,
        keys: () => openCalendarByKeyboard(page, start),
        message: keyboardHelp,
        focus: start.focusedDate,
      },
      {
        picker: start,
        keys: press(page, "ArrowRight"),
        message: "June 2026",
        focus: start.focusedDate,
      },
      {
        picker: start,
        keys: press(page, "Enter"),
        message: "",
        focus: start.input,
      },
      {
        picker: end,
        keys: () => openCalendarByKeyboard(page, end),
        message: keyboardHelp,
        focus: end.focusedDate,
      },
      {
        picker: end,
        keys: press(page, "ArrowRight"),
        message: "June 2026",
        focus: end.focusedDate,
      },
      {
        picker: end,
        keys: press(page, "PageDown"),
        message: "July 2026",
        focus: end.focusedDate,
      },
      {
        picker: end,
        keys: press(page, "Escape"),
        message: "",
        focus: end.input,
      },
    ]);
  });
});

describe("default-date variant", () => {
  test("[DR-L01] The end status region announces the selected end date whenever focus is on it", async ({
    page,
    openDateRangePicker,
  }) => {
    await openDateRangePicker("default-date");
    await expectStatusSteps(page, [
      {
        picker: end,
        keys: () => openCalendarByKeyboard(page, end),
        message: `Selected date. ${keyboardHelp}`,
        focus: end.focusedDate,
      },
      {
        picker: end,
        keys: press(page, "ArrowLeft"),
        message: "March 1995",
        focus: end.focusedDate,
      },
      {
        picker: end,
        keys: press(page, "ArrowRight"),
        message: "Selected date. March 1995",
        focus: end.focusedDate,
      },
    ]);
  });
});

/**
 * Scenario: the default end calendar opens with the keyboard help in its
 * status region, then the region loses its role, is hidden from assistive
 * technology or has live updates turned off.
 * Expected: the status region check fails for each broken region.
 */
describe(
  "default variant with a broken status region",
  { tags: ["control"] },
  () => {
    test("[DR-L01] A status region without its role fails the status region check", async ({
      page,
      openDateRangePicker,
    }) => {
      await breakStatus(
        page,
        openDateRangePicker,
        (element) => element.removeAttribute("role"),
        /end status region role/,
      );
    });

    test("[DR-L01] A status region hidden from assistive technology fails the status region check", async ({
      page,
      openDateRangePicker,
    }) => {
      await breakStatus(
        page,
        openDateRangePicker,
        (element) => element.setAttribute("aria-hidden", "true"),
        /Exposed status region count/,
      );
    });

    test("[DR-L01] A status region with live updates off fails the status region check", async ({
      page,
      openDateRangePicker,
    }) => {
      await breakStatus(
        page,
        openDateRangePicker,
        (element) => element.setAttribute("aria-live", "off"),
        /end status region aria-live/,
      );
    });
  },
);
