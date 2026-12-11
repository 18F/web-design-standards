// Focus ring and current page paint, shared by the browser and Windows high
// contrast tests.
import { expect } from "vitest";
import {
  expectFocusPaintedOnFocused,
  paintAddedByClass,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  currentPages,
  walkControls,
} from "#components/usa-pagination/pagination.mjs";

/**
 * Scenario: Tab from the sentinel before the paginations through every
 * control the current layout shows, comparing screenshots before and after
 * each Tab. `navCount` stops after the first navigations.
 * Expected: every arrow and page, the current one included, paints its
 * focus ring color on all four sides.
 */
export const expectFocusPaintedOnEveryControl = (
  page,
  variant,
  { navCount } = {},
) =>
  walkControls(
    page,
    variant,
    (control, index, before) => expectFocusPaintedOnFocused(page, before),
    { unfocusedShots: true, navCount },
  );

/**
 * Scenario: with forced colors active and the pointer away, remove and
 * restore the current page's usa-current class, comparing the pixels of its
 * item.
 * Expected: forced colors apply, and the current state still paints at
 * least 100 pixels, about a 1px ring around the 40px page, that contrast at
 * least 3:1 with the page without it.
 */
export async function expectForcedColorsKeepCurrentDistinct(page) {
  await expectForcedColorsApplied(page);
  await page.mouse.move(0, 0);
  const paint = await paintAddedByClass(
    page,
    page.locator(currentPages),
    "usa-current",
  );
  expect(
    paint.contrasting,
    "Pixels the forced-colors current state paints at 3:1",
  ).toBeGreaterThanOrEqual(100);
}
