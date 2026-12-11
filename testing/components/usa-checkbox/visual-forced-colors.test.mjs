import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { expectBoundaryContrast, solidColors } from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { capture } from "#support/pixels.mjs";
import {
  boundaryCrop,
  expectPaintedSymbol,
  expectTabPaintsFocusRing,
  indicatorCrop,
  invisibleRing,
  setChecked,
} from "#components/usa-checkbox/paint.mjs";

/**
 * The checkbox boundaryCrop extends four pixels past the ::before box; the
 * boundary may sit anywhere in that margin.
 */
const boundaryCropMargin = 4;

const firstInput = (page) => page.getByRole("checkbox").first();

const firstLabel = (page) => page.locator(".usa-checkbox__label").first();

/**
 * Forced colors removes the authored box-shadow and paints the transparent
 * outline in a system color. Whichever technique survives must paint all four
 * sides in pixels that contrast with the background, checked and unchecked.
 */
async function expectForcedColorBoundary(page) {
  await expectForcedColorsApplied(page);
  const input = firstInput(page);
  const label = firstLabel(page);
  for (const checked of [true, false]) {
    await setChecked(input, label, checked);
    expect(await input.isChecked()).toBe(checked);
    // A label click focuses the input; its ring must not stand in for the
    // boundary.
    await input.evaluate((element) => element.blur());
    const { background } = await solidColors(label);
    expectBoundaryContrast(
      await capture(page, await boundaryCrop(label)),
      background,
      { band: boundaryCropMargin },
    );
  }
}

async function expectForcedColorCheckedImage(page) {
  await expectForcedColorsApplied(page);
  const input = firstInput(page);
  const label = firstLabel(page);
  expect(await input.isChecked()).toBe(true);
  const clip = await indicatorCrop(label);
  const colors = await solidColors(label, "::before");
  expectPaintedSymbol(await capture(page, clip), colors.fill);
  await label.click();
  expect(await input.isChecked()).toBe(false);
  expect(
    await label.evaluate(
      (element) => getComputedStyle(element, "::before").backgroundImage,
    ),
  ).toBe("none");
}

describe("default variant", () => {
  /**
   * Scenario: emulate forced colors, then check and uncheck the first option.
   * Expected: in both states every edge of the control boundary paints pixels
   * that contrast with the background.
   */
  test(
    "[CB-V04] Forced colors paint a control boundary that contrasts with the background",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("default");
      await expectForcedColorBoundary(page);
    },
  );

  /**
   * Scenario: emulate forced colors, then uncheck the checked first option by
   * clicking its label.
   * Expected: the checked indicator paints a visible checkmark, and unchecking
   * removes the image.
   */
  test(
    "[CB-V04] Forced colors paint the checked image",
    { tags: ["CB-GLYPH-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("default");
      await expectForcedColorCheckedImage(page);
    },
  );

  /**
   * Scenario: emulate forced colors and Tab to the checked first option.
   * Expected: keyboard focus paints visible ring pixels around the control.
   */
  test(
    "[CB-V07] Forced colors paint a keyboard focus ring on the checked control",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("default");
      await expectForcedColorsApplied(page);
      expect(await firstInput(page).isChecked()).toBe(true);
      await expectTabPaintsFocusRing(page);
    },
  );

  /**
   * Scenario: emulate forced colors, uncheck the first option, then Tab to it.
   * Expected: keyboard focus paints visible ring pixels around the control.
   */
  test(
    "[CB-V07] Forced colors paint a keyboard focus ring on the unchecked control",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("default");
      await expectForcedColorsApplied(page);
      await firstLabel(page).click();
      expect(await firstInput(page).isChecked()).toBe(false);
      await expectTabPaintsFocusRing(page);
    },
  );

  /**
   * Scenario: emulate forced colors and hide the control boundary of the
   * third option.
   * Expected: the contrasting-boundary check rejects the missing edge.
   */
  test(
    "[CB-V04] A hidden forced-color boundary fails the forced-colors boundary check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("default");
      await expectForcedColorsApplied(page);
      const label = page.locator(".usa-checkbox__label").nth(2);
      const { background } = await solidColors(label);
      await page.addStyleTag({
        content:
          ".usa-checkbox__label::before { visibility: hidden !important; }",
      });
      const screenshot = await capture(page, await boundaryCrop(label));
      expect(() =>
        expectBoundaryContrast(screenshot, background, {
          band: boundaryCropMargin,
        }),
      ).toThrow(/edge of the boundary must contrast at least 3:1/);
    },
  );

  /**
   * Scenario: emulate forced colors, paint the focus ring in the page
   * background color, then Tab to the first option.
   * Expected: the focus paint check rejects the invisible ring.
   */
  test(
    "[CB-V07] A background-colored ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: invisibleRing(".usa-checkbox__input"),
      });
      await expect(expectTabPaintsFocusRing(page)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );
});

describe("tile variant", () => {
  /**
   * Scenario: emulate forced colors, then check and uncheck the first option.
   * Expected: in both states every edge of the control boundary paints pixels
   * that contrast with the background.
   */
  test(
    "[CB-V04] Forced colors paint a control boundary that contrasts with the background",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("tile");
      await expectForcedColorBoundary(page);
    },
  );

  /**
   * Scenario: emulate forced colors, then uncheck the checked first option by
   * clicking its label.
   * Expected: the checked indicator paints a visible checkmark, and unchecking
   * removes the image.
   */
  test(
    "[CB-V04] Forced colors paint the checked image",
    { tags: ["CB-GLYPH-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("tile");
      await expectForcedColorCheckedImage(page);
    },
  );

  /**
   * Scenario: emulate forced colors and Tab to the checked first option.
   * Expected: keyboard focus paints visible ring pixels around the control.
   */
  test(
    "[CB-V07] Forced colors paint a keyboard focus ring on the checked control",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("tile");
      await expectForcedColorsApplied(page);
      expect(await firstInput(page).isChecked()).toBe(true);
      await expectTabPaintsFocusRing(page);
    },
  );

  /**
   * Scenario: emulate forced colors, uncheck the first option, then Tab to it.
   * Expected: keyboard focus paints visible ring pixels around the control.
   */
  test(
    "[CB-V07] Forced colors paint a keyboard focus ring on the unchecked control",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCheckbox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCheckbox("tile");
      await expectForcedColorsApplied(page);
      await firstLabel(page).click();
      expect(await firstInput(page).isChecked()).toBe(false);
      await expectTabPaintsFocusRing(page);
    },
  );
});
