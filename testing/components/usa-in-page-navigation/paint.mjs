// Focus ring and current state paint of the navigation, shared by the
// browser and Windows high contrast tests.
import { expect } from "vitest";
import {
  contrast,
  expectFocusPaintedOnFocused,
  expectFocusRingContrastOnFocused,
  nonTextContrastMinimum,
  paintAddedByClass,
} from "#support/color.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  aside,
  currentLink,
  expectCurrentLink,
  linkLabels,
} from "#components/usa-in-page-navigation/navigation.mjs";

/**
 * Tabs from the button before the navigation until focus leaves it, and
 * calls `visit` with a screenshot taken before each Tab that lands on the
 * title or a link. Expects the title and every link to be visited.
 */
async function walkNavigationFocus(page, variant, visit) {
  await page.locator("#before-in-page-navigation").focus();
  let visited = 0;
  for (;;) {
    const before = await unfocusedShot(page);
    await page.keyboard.press("Tab");
    if (
      !(await aside(page).evaluate((element) =>
        element.contains(document.activeElement),
      ))
    )
      break;
    visited += 1;
    await visit(before);
  }
  expect(visited, "The title and every link").toBe(
    linkLabels[variant].length + 1,
  );
}

/**
 * Scenario: Tab from the button before the navigation through the title and
 * every link, comparing screenshots before and after each Tab.
 * Expected: the title and each link, the current one included, paint their
 * focus ring color on all four sides.
 */
export const expectNavigationFocusPainted = (page, variant) =>
  walkNavigationFocus(page, variant, (before) =>
    expectFocusPaintedOnFocused(page, before),
  );

/**
 * Scenario: Tab through the title and every link, sampling the pixels just
 * inside and just outside each focus ring.
 * Expected: the ring contrasts at least 3:1 with both.
 */
export const expectNavigationRingContrast = (page, variant) =>
  walkNavigationFocus(page, variant, () =>
    expectFocusRingContrastOnFocused(page),
  );

/**
 * Scenario: with forced colors applied, compare the current link's item
 * with and without its current state.
 * Expected: the current state still paints at least 20 pixels that
 * contrast at least 3:1 with what shows without it, so the current link
 * stays apart from the others.
 */
export async function expectForcedColorsCurrentVisible(page) {
  await expectForcedColorsApplied(page);
  await expectCurrentLink(page, linkLabels.default[0]);
  await page.mouse.move(0, 0);
  const paint = await paintAddedByClass(page, currentLink(page), "usa-current");
  expect(
    paint.count,
    "The forced-colors current state must be painted",
  ).toBeGreaterThanOrEqual(20);
  expect(
    contrast(paint.painted, paint.behind),
    `Forced-colors current state contrast: rgb(${paint.painted.join(",")}) against rgb(${paint.behind.join(",")})`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}
