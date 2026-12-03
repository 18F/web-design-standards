import { expect } from "vitest";
import {
  expectFocusPaintedThroughLinks,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  linksOf,
  textLinks,
  walkOptions,
} from "#components/usa-identifier/identifier.mjs";

/**
 * At 1280px the required links take four columns and no label wraps. At
 * 320px they stack in one column and the disclaimer's agency link wraps onto
 * a second line.
 */
export const wideViewport = desktopContext.viewport;
/** At 640px the required links take two columns. */
export const tabletViewport = { width: 640, height: 900 };
export const viewports = [wideViewport, narrowViewport];

/**
 * The color the focused link's ring may paint besides its computed color.
 * Links whose empty href points at the page itself render visited, and in
 * forced colors Firefox paints a visited link's ring in the VisitedText
 * system color, while computed styles report the unvisited LinkText color.
 */
const visitedRingColors = (page) =>
  page.evaluate(() => {
    const link = document.activeElement;
    if (
      !window.matchMedia("(forced-colors: active)").matches ||
      link.href !== window.location.href
    )
      return [];
    const probe = document.createElement("span");
    probe.style.color = "VisitedText";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return [color];
  });

/**
 * Scenario: at each of `sizes` (1280px and 320px by default), Tab from the
 * sentinel before the identifier through every link, comparing screenshots
 * before and after each Tab.
 * Expected: every logo and text link paints its focus ring color on all four
 * sides, and a link that wraps paints a ring on all four sides of each line.
 */
export function expectFocusPaintedOnEveryLink(
  page,
  variant,
  sizes = viewports,
) {
  const { labels, ...walk } = walkOptions(variant);
  return expectFocusPaintedThroughLinks(page, labels, sizes, {
    walk,
    paint: async (focused) => ({
      eachLine: true,
      alternateColors: await visitedRingColors(focused),
    }),
  });
}

/**
 * Scenario: at 1280px, where no label wraps, read the row of pixels under
 * each text link's label with the pointer away.
 * Expected: each link paints an underline across at least 80% of its label,
 * so the disclaimer's agency links stand apart from the sentence around them
 * and every link is shown as a link without relying on color.
 */
export async function expectLinksUnderlined(page, variant) {
  await page.setViewportSize(wideViewport);
  await page.mouse.move(0, 0);
  const all = await page.locator(textLinks).all();
  const labels = linksOf(variant).filter(({ kind }) => kind !== "logo");
  expect(all.length, "Text links").toBe(labels.length);
  for (const [index, link] of all.entries())
    await expectUnderlinePainted(page, link, `"${labels[index].label}"`);
}
