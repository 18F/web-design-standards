import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-date-picker/fixture.mjs";
import {
  expectBorderContrast,
  expectCssIconPainted,
  expectFocusRingPainted,
} from "#support/color.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";
import {
  focusedDate,
  input,
  openCalendar,
  toggle,
} from "#components/usa-date-picker/calendar.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "date-picker",
  startFixtureServer,
});
const fixedClock = { contextOptions, preparePage };

const navigation = [
  ".usa-date-picker__calendar__previous-year",
  ".usa-date-picker__calendar__previous-month",
  ".usa-date-picker__calendar__next-month",
  ".usa-date-picker__calendar__next-year",
].map((selector) => `${openCalendar} ${selector}`);

/**
 * Checks the field border and toggle icon, opens the calendar from the
 * toggle with Enter, then checks the navigation icons.
 */
async function expectFieldAndIconsPainted(page) {
  await expectBorderContrast(page.locator(input));
  await expectCssIconPainted(page, page.locator(toggle));
  await tabTo(page, toggle);
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, focusedDate);
  for (const selector of navigation)
    await expectCssIconPainted(page, page.locator(selector));
}

/**
 * Tabs into the field and checks its ring, opens the calendar from the
 * toggle with Enter and checks the ring on the focused date.
 */
async function expectFieldAndDateFocusPainted(page) {
  await tabTo(page, input);
  await expectFocusRingPainted(page, page.locator(input));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, focusedDate);
  await expectFocusRingPainted(page, page.locator(focusedDate));
}

/**
 * Tabs to the toggle and checks its ring, opens the calendar with Enter and
 * Shift+Tabs to each navigation button, checking each ring.
 */
async function expectIconButtonFocusPainted(page) {
  await tabTo(page, toggle);
  await expectFocusRingPainted(page, page.locator(toggle));
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, focusedDate);
  for (const selector of [...navigation].reverse()) {
    await tabTo(page, selector, { key: "Shift+Tab" });
    await expectFocusRingPainted(page, page.locator(selector));
  }
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    1,
  );
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, then open the default date picker's calendar from the toggle
   * with Enter.
   * Expected: OS and browser palettes agree, and the field border and every
   * icon are painted.
   */
  test("[DP-W01] The field border and icons stay painted", async () => {
    await withVariantInPalette(
      "light",
      "default",
      expectFieldAndIconsPainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed light contrast palette, Tab into the
   * default date picker and open its calendar from the toggle with Enter.
   * Expected: the field and the focused date show a focus ring.
   */
  test("[DP-W02] Keyboard focus on the field and a date stays painted", async () => {
    await withVariantInPalette(
      "light",
      "default",
      expectFieldAndDateFocusPainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed light contrast palette, Tab to the toggle,
   * open the calendar with Enter and Shift+Tab to each navigation button.
   * Expected: the toggle and each navigation button show a focus ring on all
   * four sides.
   */
  test(
    "[DP-W02] Keyboard focus on the toggle and navigation buttons stays painted",
    { tags: ["DP-ICON-FOCUS-CLIPPED-FORCED-COLORS"] },
    async () => {
      await withVariantInPalette(
        "light",
        "default",
        expectIconButtonFocusPainted,
        fixedClock,
      );
    },
  );
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, then open the default date picker's calendar from the toggle
   * with Enter.
   * Expected: OS and browser palettes agree, and the field border and every
   * icon are painted.
   */
  test("[DP-W01] The field border and icons stay painted", async () => {
    await withVariantInPalette(
      "dark",
      "default",
      expectFieldAndIconsPainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed dark contrast palette, Tab into the
   * default date picker and open its calendar from the toggle with Enter.
   * Expected: the field and the focused date show a focus ring.
   */
  test("[DP-W02] Keyboard focus on the field and a date stays painted", async () => {
    await withVariantInPalette(
      "dark",
      "default",
      expectFieldAndDateFocusPainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed dark contrast palette, Tab to the toggle,
   * open the calendar with Enter and Shift+Tab to each navigation button.
   * Expected: the toggle and each navigation button show a focus ring on all
   * four sides.
   */
  test(
    "[DP-W02] Keyboard focus on the toggle and navigation buttons stays painted",
    { tags: ["DP-ICON-FOCUS-CLIPPED-FORCED-COLORS"] },
    async () => {
      await withVariantInPalette(
        "dark",
        "default",
        expectIconButtonFocusPainted,
        fixedClock,
      );
    },
  );
});
