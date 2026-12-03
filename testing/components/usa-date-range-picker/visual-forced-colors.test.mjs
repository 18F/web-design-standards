import { describe } from "vitest";
import { test, expect } from "#components/usa-date-range-picker/browser.mjs";
import {
  expectChoiceOutlined,
  expectCssIconPainted,
  expectFocusRingPainted,
} from "#support/color.mjs";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  dateButton,
  end,
  openCalendarByKeyboard,
  previewByKeyboard,
  start,
} from "#components/usa-date-range-picker/range.mjs";

async function forceColors(page) {
  await page.emulateMedia({ forcedColors: "active" });
  await expectForcedColorsApplied(page);
}

describe("default variant", () => {
  /**
   * Scenario: emulate forced colors, then check both toggle icons.
   * Expected: each icon, painted through its mask in system colors, forms a
   * visible symbol with at least 3:1 contrast.
   */
  test(
    "[DR-V06] Forced colors keep both toggle icons painted",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openDateRangePicker }) => {
      await forceColors(page);
      await openDateRangePicker("default");
      for (const picker of [start, end])
        await expectCssIconPainted(page, page.locator(picker.toggle));
    },
  );

  /**
   * Scenario: emulate forced colors and Tab to each toggle.
   * Expected: each toggle shows a painted focus ring.
   */
  test(
    "[DR-V08] Forced colors keep keyboard focus visible on both toggles",
    { tags: ["DP-ICON-FOCUS-CLIPPED-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openDateRangePicker }) => {
      await forceColors(page);
      await openDateRangePicker("default");
      for (const picker of [start, end]) {
        await tabTo(page, picker.toggle);
        await expectFocusRingPainted(page, page.locator(picker.toggle));
      }
    },
  );

  /**
   * Scenario: emulate forced colors, choose June 16 as the start date, open
   * the end calendar and move the keyboard preview to June 19, then screenshot
   * June 17 and 18.
   * Expected: a boundary with at least 3:1 contrast against each date's own
   * fill runs along all four sides, so the preview shows without color.
   */
  test(
    "[DR-V06] Forced colors keep dates inside the keyboard range preview outlined",
    {
      tags: ["DR-WITHIN-RANGE-CONTRAST-FORCED-COLORS", "WEBKIT-FORCED-COLORS"],
    },
    async ({ page, openDateRangePicker }) => {
      await forceColors(page);
      await openDateRangePicker("default");
      await previewByKeyboard(page);
      for (const iso of ["2026-06-17", "2026-06-18"])
        await expectChoiceOutlined(page, page.locator(dateButton(end, iso)));
    },
  );
});

describe("default-date variant", () => {
  /**
   * Scenario: emulate forced colors, Tab into each field, then open the end
   * calendar of the March 6 to 15, 1995 range on the March 15 range end,
   * press ArrowLeft to focus March 14 inside the range, and open the start
   * calendar on the March 6 range start.
   * Expected: both fields and each focused range date show a painted focus
   * ring.
   */
  test(
    "[DR-V08] Forced colors keep keyboard focus visible on both fields and range dates",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openDateRangePicker }) => {
      await forceColors(page);
      await openDateRangePicker("default-date");
      for (const picker of [start, end]) {
        await tabTo(page, picker.input);
        await expectFocusRingPainted(page, page.locator(picker.input));
      }
      await openCalendarByKeyboard(page, end);
      await expectFocusRingPainted(page, page.locator(end.focusedDate));
      await page.keyboard.press("ArrowLeft");
      await expectFocusMatches(page, dateButton(end, "1995-03-14"));
      await expectFocusRingPainted(page, page.locator(end.focusedDate));
      await page.keyboard.press("Escape");
      await openCalendarByKeyboard(page, start);
      await expectFocusMatches(page, dateButton(start, "1995-03-06"));
      await expectFocusRingPainted(page, page.locator(start.focusedDate));
    },
  );

  /**
   * Scenario: emulate forced colors, open the end calendar of the March 6 to
   * 15, 1995 range with the keyboard, move focus off the range and screenshot
   * the range start and the range end.
   * Expected: a boundary with at least 3:1 contrast against each date's own
   * fill runs along all four sides, so both ends show without color.
   */
  test(
    "[DR-V06] Forced colors keep the range start and end outlined",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openDateRangePicker }) => {
      await forceColors(page);
      await openDateRangePicker("default-date");
      await openCalendarByKeyboard(page, end);
      await page.keyboard.press("ArrowRight");
      for (const iso of ["1995-03-06", "1995-03-15"])
        await expectChoiceOutlined(page, page.locator(dateButton(end, iso)));
    },
  );

  /**
   * Scenario: emulate forced colors, open the end calendar of the March 6 to
   * 15, 1995 range with the keyboard, move focus off the range and screenshot
   * March 10 inside the range.
   * Expected: a boundary with at least 3:1 contrast against the date's own
   * fill runs along all four sides, so the range shows without color.
   */
  test(
    "[DR-V06] Forced colors keep dates inside the range outlined",
    {
      tags: ["DR-WITHIN-RANGE-CONTRAST-FORCED-COLORS", "WEBKIT-FORCED-COLORS"],
    },
    async ({ page, openDateRangePicker }) => {
      await forceColors(page);
      await openDateRangePicker("default-date");
      await openCalendarByKeyboard(page, end);
      await page.keyboard.press("ArrowRight");
      await expectChoiceOutlined(
        page,
        page.locator(dateButton(end, "1995-03-10")),
      );
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: emulate forced colors, strip the border, outline and shadow
   * from dates inside the range, open the end calendar of the March 6 to 15,
   * 1995 range and screenshot March 10.
   * Expected: the date outline check rejects the date, since nothing but its
   * fill marks it.
   */
  test(
    "[DR-V06] A date inside the range without its border fails the date outline check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openDateRangePicker }) => {
      await forceColors(page);
      await openDateRangePicker("default-date");
      await page.addStyleTag({
        content:
          ".usa-date-picker__calendar__date--within-range { border: none !important; outline: none !important; box-shadow: none !important; }",
      });
      await openCalendarByKeyboard(page, end);
      await page.keyboard.press("ArrowRight");
      await expect(
        expectChoiceOutlined(page, page.locator(dateButton(end, "1995-03-10"))),
      ).rejects.toThrow(/edge of the boundary must contrast/);
    },
  );
});
