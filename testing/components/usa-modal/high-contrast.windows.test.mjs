import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-modal/fixture.mjs";
import {
  contrast,
  expectKeyPaintsFocus,
  nonTextContrastMinimum,
  solidColors,
} from "#support/color.mjs";
import { activeMatches } from "#support/focus.mjs";
import { createWindowsContrast } from "#support/windows-contrast.mjs";
import {
  closeButton,
  footerAction,
  openWithKey,
  waitForPaint,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

const { withVariantInPalette } = createWindowsContrast({
  component: "modal",
  startFixtureServer,
});

/** Opens the default dialog by keyboard, then runs `check`. */
const whenOpen = (check) => async (page) => {
  await openWithKey(page);
  await waitForPaint(page);
  await check(page);
};

/**
 * From the second action, Tab to the close button: its ring must be painted
 * and reach 3:1 against the dialog.
 */
async function expectCloseRing(page) {
  await page.keyboard.press("Tab");
  expect(await activeMatches(page, footerAction(2))).toBe(true);
  const ring = await expectKeyPaintsFocus(page, closeButton, "Tab");
  const surface = await solidColors(page.locator(`${wrapper} .usa-modal`));
  expect(
    contrast(ring, surface.background),
    "Close button focus ring contrast",
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}

describe("installed light palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the light contrast
   * palette, open the default dialog with the keyboard and Tab to the close
   * button.
   * Expected: OS and browser palettes agree and the close button shows a
   * painted focus ring with at least 3:1 contrast against the dialog.
   */
  test("[MD-W01] Keyboard focus paints a ring around the close button", async () => {
    await withVariantInPalette("light", "default", whenOpen(expectCloseRing));
  });
});

describe("installed dark palette", () => {
  /**
   * Scenario: on a disposable Windows runner, install the dark contrast
   * palette, open the default dialog with the keyboard and Tab to the close
   * button.
   * Expected: OS and browser palettes agree and the close button shows a
   * painted focus ring with at least 3:1 contrast against the dialog.
   */
  test("[MD-W01] Keyboard focus paints a ring around the close button", async () => {
    await withVariantInPalette("dark", "default", whenOpen(expectCloseRing));
  });
});
