import {
  expectBorderContrast,
  expectEdgeContrast,
  expectFocusPaintedOnFocused,
  expectPaintContrast,
  expectTextContrast,
  solidColors,
} from "#support/color.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import {
  field,
  iconWidths,
  layoutWidths,
  submit,
  tabFromBefore,
  viewportAt,
} from "#components/usa-search/assertions.mjs";

/** Hides the icon image the button shows outside forced colors. */
export const hideIcon =
  ".usa-search__submit-icon { visibility: hidden !important; }";

/** Hides the masked icon forced colors draw in the image's place. */
export const hideForcedIcon =
  '.usa-search [type="submit"]::before { visibility: hidden !important; }';

/**
 * Scenario: at each layout width, Tab onto the field (`steps` 1) or the
 * button (`steps` 2), comparing a screenshot taken before focus arrived
 * with one after.
 * Expected: focus paints the ring color on all four sides of the control.
 */
export async function expectFocusPaintedAtLayoutWidths(page, steps) {
  for (const width of layoutWidths) {
    await page.setViewportSize(viewportAt(width));
    await tabFromBefore(page, steps - 1);
    const before = await unfocusedShot(page);
    await page.keyboard.press("Tab");
    await fontsSettled(page);
    await expectFocusPaintedOnFocused(page, before);
  }
}

/**
 * Scenario: at each width where the button shows the search icon, screenshot
 * the button with and without the icon that `hideCss` hides.
 * Expected: the pixels the icon paints contrast at least 3:1 with the button
 * behind them.
 */
export async function expectIconContrast(page, variant, hideCss) {
  for (const width of iconWidths[variant]) {
    await page.setViewportSize(viewportAt(width));
    await expectPaintContrast(
      page,
      submit(page),
      hideCss,
      `Search icon at ${width}px`,
    );
  }
}

/**
 * Scenario: read the field's border against the page and sample the
 * button's edges against the page around them.
 * Expected: the field border and the button's edge each contrast at least
 * 3:1 with the page, so both controls show where they are.
 */
export async function expectBoundaries(page) {
  const { background } = await solidColors(page.locator("main"));
  await expectBorderContrast(field(page), { against: background });
  await expectEdgeContrast(page, submit(page), "Search button", {
    neighbors: ".usa-button",
  });
}

/**
 * Scenario: under forced colors, read the field border and the button's
 * edges against the page, then, where the button shows its text, read the
 * text at 1280px.
 * Expected: the border and the edges contrast at least 3:1 with the page and
 * the text at least 4.5:1 with the button. `state` names the palette in
 * failure messages.
 */
export async function expectForcedBoundaries(page, withText, state) {
  await expectBoundaries(page);
  if (!withText) return;
  await page.setViewportSize(viewportAt(1280));
  await expectTextContrast(page.locator(".usa-search__submit-text"), {
    state,
  });
}
