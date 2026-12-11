import { describe, test } from "vitest";
import { startFixtureServer } from "#components/usa-checkbox/fixture.mjs";
import { rgb, solidColors } from "#support/color.mjs";
import { capture, expectPaintedFocus, focusCrop } from "#support/pixels.mjs";
import {
  createWindowsContrast,
  installedPaletteTimeout,
} from "#support/windows-contrast.mjs";
import {
  expectDistinctCheckboxShapes,
  expectPaintedSymbol,
  indicatorCrop,
  symbolShape,
  tabToCheckbox,
} from "#components/usa-checkbox/paint.mjs";

const { withInstalledPalette, openVariant, expectBrowserFollowsPalette } =
  createWindowsContrast({ component: "checkbox", startFixtureServer });

/**
 * The first three labels are checked, mixed and unchecked. Checked and mixed
 * paint a symbol, and all three shapes differ.
 */
async function expectDistinctPaintedSymbols(page) {
  const shapes = {};
  for (const [index, state] of ["checked", "mixed", "unchecked"].entries()) {
    const label = page.locator(".usa-checkbox__label").nth(index);
    const colors = await solidColors(label, "::before");
    const symbol = await capture(page, await indicatorCrop(label));
    if (state !== "unchecked") expectPaintedSymbol(symbol, colors.fill);
    shapes[state] = symbolShape(symbol, colors.fill);
  }
  expectDistinctCheckboxShapes(shapes);
}
/** Each enabled checkbox, reached by Tab, paints its label's outline color. */
async function expectEachEnabledCheckboxPaintsFocus(page) {
  for (const input of await page
    .locator(".usa-checkbox__input:not(:disabled)")
    .all()) {
    await tabToCheckbox(page, input);
    const label = page.locator(
      `label[for="${await input.getAttribute("id")}"]`,
    );
    const clip = await focusCrop(label);
    const color = await label.evaluate(
      (element) => getComputedStyle(element, "::before").outlineColor,
    );
    const focused = await capture(page, clip);
    await input.evaluate((element) => element.blur());
    expectPaintedFocus(await capture(page, clip), focused, rgb(color));
  }
}
describe("installed light palette", () => {
  test(
    "[CB-W01] Keyboard focus and checked and mixed symbols stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withInstalledPalette("light", async ({ page, windows }) => {
        await openVariant(page, "indeterminate");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectDistinctPaintedSymbols(page);
        await expectEachEnabledCheckboxPaintsFocus(page);

        await openVariant(page, "indeterminate-tile");
        await expectBrowserFollowsPalette(page, windows, "light");
        await expectDistinctPaintedSymbols(page);
        await expectEachEnabledCheckboxPaintsFocus(page);
      });
    },
  );
});
describe("installed dark palette", () => {
  test(
    "[CB-W01] Keyboard focus and checked and mixed symbols stay visible",
    { timeout: installedPaletteTimeout },
    async () => {
      await withInstalledPalette("dark", async ({ page, windows }) => {
        await openVariant(page, "indeterminate");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectDistinctPaintedSymbols(page);
        await expectEachEnabledCheckboxPaintsFocus(page);

        await openVariant(page, "indeterminate-tile");
        await expectBrowserFollowsPalette(page, windows, "dark");
        await expectDistinctPaintedSymbols(page);
        await expectEachEnabledCheckboxPaintsFocus(page);
      });
    },
  );
});
