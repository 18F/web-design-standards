import { expect } from "vitest";
import { expectFocusPaintedThroughLinks } from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { layouts, links } from "#components/usa-side-navigation/sidenav.mjs";

// The mobile layout insets the current bar 4px from the link's left edge.
export const viewports = [desktopContext.viewport, narrowViewport];

export const fontWeight = (locator) =>
  locator.evaluate((element) => Number(getComputedStyle(element).fontWeight));

/**
 * Scenario: at each of `sizes` (1280px and 320px by default), Tab from the
 * sentinel before the side navigation through every link, comparing
 * screenshots before and after each Tab.
 * Expected: every link, current and nested ones included, paints its focus
 * ring color on all four sides.
 * Each failure starts with its viewport width.
 */
export const expectFocusPaintedOnEveryLink = (
  page,
  variant,
  sizes = viewports,
) =>
  expectFocusPaintedThroughLinks(
    page,
    layouts[variant].map(({ label }) => label),
    sizes,
    { walk: { name: "side-navigation", selector: links } },
  );

/**
 * Scenario: with forced colors active, compare each current link with the
 * others.
 * Expected: forced colors apply, and each current link stays at least 300
 * heavier than every other link, so it is still told apart without color.
 */
export async function expectForcedColorsKeepCurrentDistinct(page, variant) {
  await expectForcedColorsApplied(page);
  const all = page.locator(links);
  const layout = layouts[variant];
  for (const [index, { label, current }] of layout.entries()) {
    if (!current) continue;
    const weight = await fontWeight(all.nth(index));
    for (const [other, item] of layout.entries())
      if (!item.current)
        expect(
          weight - (await fontWeight(all.nth(other))),
          `In forced colors the current link "${label}" must be bolder than link ${other + 1}`,
        ).toBeGreaterThanOrEqual(300);
  }
}
