import { describe } from "vitest";
import { test, expect } from "#components/usa-date-picker/browser.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import {
  focusedChoice,
  focusedDate,
  input,
  openByKeyboard,
  selectionButton,
  status,
} from "#components/usa-date-picker/calendar.mjs";

const keyboardHelp =
  "You can navigate by day using left and right arrows. Weeks by using up and down arrows. Months by using page up and page down keys. Years by using shift plus page up and shift plus page down. Home and end keys navigate to the beginning and end of a week";

async function expectExposedStatus(page) {
  const region = page.locator(status);
  expect(await region.count(), "Status region count").toBe(1);
  expect(await region.getAttribute("role"), "Status region role").toBe(
    "status",
  );
  expect(
    await region.getAttribute("aria-live"),
    "Status region aria-live",
  ).not.toBe("off");
  expect(
    await page.locator("#date-picker-example").getByRole("status").count(),
    "Exposed status region count",
  ).toBe(1);
  return region;
}

/**
 * Presses each step's keys and expects the message in the status region that
 * existed before the first key, with focus on the step's control rather than
 * the region.
 */
async function expectStatusSteps(page, steps) {
  const region = await expectExposedStatus(page);
  const original = await region.elementHandle();
  try {
    for (const { keys, message, focus } of steps) {
      await keys();
      await expectExposedStatus(page);
      expect(
        await region.evaluate((element, first) => element === first, original),
        "The status region must be the original element",
      ).toBe(true);
      expect((await original.textContent()).trim(), "Status message").toBe(
        message,
      );
      await expectFocusMatches(page, focus);
    }
  } finally {
    await original.dispose();
  }
}

const press = (page, key) => () => page.keyboard.press(key);
const openView = (page, view) => async () => {
  await tabTo(page, selectionButton(view), { key: "Shift+Tab" });
  await page.keyboard.press("Enter");
};

/**
 * Applies `defect` to the status region and expects the status region check
 * to fail with the `failure` message the defect breaks.
 */
async function breakStatus(page, openDatePicker, defect, failure) {
  await openDatePicker("default");
  await openByKeyboard(page);
  const region = await expectExposedStatus(page);
  expect((await region.textContent()).trim(), "Status message").toBe(
    keyboardHelp,
  );
  await region.evaluate(defect);
  await expect(expectExposedStatus(page)).rejects.toThrow(failure);
}

describe("default variant", () => {
  test("[DP-L01] The status region announces keyboard help, months and views without taking focus", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default");
    const region = await expectExposedStatus(page);
    expect((await region.textContent()).trim(), "Closed status message").toBe(
      "",
    );
    await expectStatusSteps(page, [
      {
        keys: () => openByKeyboard(page),
        message: keyboardHelp,
        focus: focusedDate,
      },
      {
        keys: press(page, "ArrowRight"),
        message: "June 2026",
        focus: focusedDate,
      },
      {
        keys: press(page, "PageDown"),
        message: "July 2026",
        focus: focusedDate,
      },
      {
        keys: openView(page, "month"),
        message: "Select a month.",
        focus: focusedChoice("month"),
      },
      { keys: press(page, "Enter"), message: "July 2026", focus: focusedDate },
      {
        keys: openView(page, "year"),
        message: "Showing years 2016 to 2027. Select a year.",
        focus: focusedChoice("year"),
      },
      { keys: press(page, "Escape"), message: "", focus: input },
    ]);
  });
});

describe("default-date variant", () => {
  test("[DP-L01] The status region announces the selected date whenever focus is on it", async ({
    page,
    openDatePicker,
  }) => {
    await openDatePicker("default-date");
    await expectStatusSteps(page, [
      {
        keys: () => openByKeyboard(page),
        message: `Selected date. ${keyboardHelp}`,
        focus: focusedDate,
      },
      {
        keys: press(page, "ArrowRight"),
        message: "March 1995",
        focus: focusedDate,
      },
      {
        keys: press(page, "ArrowLeft"),
        message: "Selected date. March 1995",
        focus: focusedDate,
      },
    ]);
  });
});

/**
 * Scenario: the default calendar opens with the keyboard help in its status
 * region, then the region loses its role, is hidden from assistive technology
 * or has live updates turned off.
 * Expected: the status region check fails for each broken region.
 */
describe(
  "default variant with a broken status region",
  { tags: ["control"] },
  () => {
    test("[DP-L01] A status region without its role fails the status region check", async ({
      page,
      openDatePicker,
    }) => {
      await breakStatus(
        page,
        openDatePicker,
        (element) => element.removeAttribute("role"),
        /Status region role/,
      );
    });

    test("[DP-L01] A status region hidden from assistive technology fails the status region check", async ({
      page,
      openDatePicker,
    }) => {
      await breakStatus(
        page,
        openDatePicker,
        (element) => element.setAttribute("aria-hidden", "true"),
        /Exposed status region count/,
      );
    });

    test("[DP-L01] A status region with live updates off fails the status region check", async ({
      page,
      openDatePicker,
    }) => {
      await breakStatus(
        page,
        openDatePicker,
        (element) => element.setAttribute("aria-live", "off"),
        /Status region aria-live/,
      );
    });
  },
);
