import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-date-range-picker/fixture.mjs";
import {
  expectBorderContrast,
  expectChoiceOutlined,
  expectCssIconPainted,
  expectFocusRingPainted,
} from "#support/color.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";
import { openCalendar } from "#components/usa-date-picker/calendar.mjs";
import {
  dateButton,
  end,
  start,
} from "#components/usa-date-range-picker/range.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "date-range-picker",
  startFixtureServer,
});
const fixedClock = { contextOptions, preparePage };

const navigation = [
  ".usa-date-picker__calendar__previous-year",
  ".usa-date-picker__calendar__previous-month",
  ".usa-date-picker__calendar__next-month",
  ".usa-date-picker__calendar__next-year",
].map((selector) => `${end.openCalendar} ${selector}`);

/**
 * Checks both field borders and toggle icons, opens the end calendar of the
 * March 6 to 15, 1995 range from its toggle with Enter, moves focus off the
 * range and checks the range start, a date inside the range, the range end
 * and the icons of the forward navigation buttons. The backward buttons are
 * disabled at the range start and show no icon.
 */
async function expectFieldsAndRangePainted(page) {
  for (const picker of [start, end]) {
    await expectBorderContrast(page.locator(picker.input));
    await expectCssIconPainted(page, page.locator(picker.toggle));
  }
  await tabTo(page, end.toggle);
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, dateButton(end, "1995-03-15"));
  await page.keyboard.press("ArrowRight");
  for (const iso of ["1995-03-06", "1995-03-10", "1995-03-15"])
    await expectChoiceOutlined(page, page.locator(dateButton(end, iso)));
  const enabledNavigation = await page
    .locator(navigation.map((selector) => `${selector}:enabled`).join(", "))
    .all();
  expect(enabledNavigation.length, "Enabled navigation button count").toBe(2);
  for (const button of enabledNavigation)
    await expectCssIconPainted(page, button);
}

/**
 * Tabs into each field and checks its ring, opens the end calendar of the
 * March 6 to 15, 1995 range from its toggle with Enter and checks the ring
 * on the focused range end.
 */
async function expectFieldAndDateFocusPainted(page) {
  for (const picker of [start, end]) {
    await tabTo(page, picker.input);
    await expectFocusRingPainted(page, page.locator(picker.input));
  }
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, dateButton(end, "1995-03-15"));
  await expectFocusRingPainted(page, page.locator(end.focusedDate));
}

/**
 * Tabs to each toggle and checks its ring, opens the end calendar with Enter
 * and Shift+Tabs to each navigation button, checking each ring. No date is
 * chosen, so every navigation button is enabled.
 */
async function expectIconButtonFocusPainted(page) {
  for (const picker of [start, end]) {
    await tabTo(page, picker.toggle);
    await expectFocusRingPainted(page, page.locator(picker.toggle));
  }
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, end.focusedDate);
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
   * palette, then open the end calendar of the default-date range picker
   * from its toggle with Enter and move focus off the range.
   * Expected: OS and browser palettes agree, both field borders and every
   * shown icon are painted, and the range start, end and dates inside the
   * range are outlined.
   */
  test("[DR-W01] Both field borders, icons and the range outline stay painted", async () => {
    await withVariantInPalette(
      "light",
      "default-date",
      expectFieldsAndRangePainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed light contrast palette, Tab into both
   * fields of the default-date range picker and open the end calendar from
   * its toggle with Enter.
   * Expected: both fields and the focused range end show a focus ring.
   */
  test("[DR-W02] Keyboard focus on both fields and a range date stays painted", async () => {
    await withVariantInPalette(
      "light",
      "default-date",
      expectFieldAndDateFocusPainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed light contrast palette, Tab to each toggle
   * of the default range picker, open the end calendar with Enter and
   * Shift+Tab to each navigation button.
   * Expected: both toggles and each navigation button show a focus ring on
   * all four sides.
   */
  test(
    "[DR-W02] Keyboard focus on both toggles and the navigation buttons stays painted",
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
   * palette, then open the end calendar of the default-date range picker
   * from its toggle with Enter and move focus off the range.
   * Expected: OS and browser palettes agree, both field borders and every
   * shown icon are painted, and the range start, end and dates inside the
   * range are outlined.
   */
  test("[DR-W01] Both field borders, icons and the range outline stay painted", async () => {
    await withVariantInPalette(
      "dark",
      "default-date",
      expectFieldsAndRangePainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed dark contrast palette, Tab into both fields
   * of the default-date range picker and open the end calendar from its
   * toggle with Enter.
   * Expected: both fields and the focused range end show a focus ring.
   */
  test("[DR-W02] Keyboard focus on both fields and a range date stays painted", async () => {
    await withVariantInPalette(
      "dark",
      "default-date",
      expectFieldAndDateFocusPainted,
      fixedClock,
    );
  });

  /**
   * Scenario: with the installed dark contrast palette, Tab to each toggle
   * of the default range picker, open the end calendar with Enter and
   * Shift+Tab to each navigation button.
   * Expected: both toggles and each navigation button show a focus ring on
   * all four sides.
   */
  test(
    "[DR-W02] Keyboard focus on both toggles and the navigation buttons stays painted",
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
