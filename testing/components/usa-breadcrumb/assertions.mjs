import { expect } from "vitest";
import {
  expectFocusPaintedOnFocused,
  expectPaintContrast,
} from "#support/color.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  fullViewport,
  hideBackArrow,
  hideSeparatorAfter,
  items,
  parentLink,
  tabThroughTrail,
  trails,
  walkLinks,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

/**
 * Scenario: at 1280px, Tab from the sentinel before the breadcrumb through
 * every link, comparing screenshots before and after each Tab.
 * Expected: every link paints its focus ring color on all four sides.
 */
export async function expectFocusPaintedOnEveryLink(page, variant) {
  await page.setViewportSize(fullViewport);
  await walkLinks(
    page,
    variant,
    (index, before) => expectFocusPaintedOnFocused(page, before),
    { unfocusedShots: true },
  );
}

/**
 * Scenario: at 320px, where the trail shows only the parent link, Tab from
 * the sentinel before the breadcrumb until focus leaves it, comparing
 * screenshots before and after each Tab.
 * Expected: Tab reaches the parent link, and every link it lands on paints
 * its focus ring color on all four sides inside the viewport.
 */
export async function expectFocusPaintedWhereTabLands(page, variant) {
  await page.setViewportSize(narrowViewport);
  const reached = await tabThroughTrail(page, (index, before) =>
    expectFocusPaintedOnFocused(page, before),
  );
  expect(reached, "Links Tab reaches at 320px").toContain(
    trails[variant].links.length - 1,
  );
}

/**
 * Scenario: at 320px, where the trail shows only the parent link, Tab from
 * the sentinel before the breadcrumb until focus leaves it, comparing
 * screenshots before and after the Tab onto the parent link.
 * Expected: Tab reaches the parent link, and it paints its focus ring color
 * on all four sides.
 */
export async function expectParentFocusPainted(page, variant) {
  await page.setViewportSize(narrowViewport);
  const parent = trails[variant].links.length - 1;
  const reached = await tabThroughTrail(page, (index, before) =>
    index === parent ? expectFocusPaintedOnFocused(page, before) : undefined,
  );
  expect(reached, "Links Tab reaches at 320px").toContain(parent);
}

/**
 * Resolves once every mask image the breadcrumb's icons use has loaded and
 * a frame has painted. The back arrow exists only below 480px, so after a
 * resize its mask can still be loading and paint nothing.
 */
async function iconsLoaded(page) {
  await page.evaluate(async () => {
    const urls = new Set();
    for (const element of document.querySelectorAll(
      ".usa-breadcrumb__list-item, .usa-breadcrumb__link",
    ))
      for (const pseudo of ["::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        const value = `${style.maskImage} ${style.webkitMaskImage}`;
        for (const [, url] of value.matchAll(/url\("?([^")]+)"?\)/g))
          urls.add(url);
      }
    // A mask that fails to load paints nothing, which the pixel comparison
    // then reports, so a failed decode only ends the wait.
    await Promise.all(
      [...urls].map((url) => {
        const image = document.createElement("img");
        image.src = url;
        return image.decode().catch(() => {});
      }),
    );
  });
  await nextFrames(page);
}

/**
 * Scenario: at 1280px, hide each separator in turn and compare the pixels;
 * then at 320px hide the parent link's back arrow and compare again.
 * Expected: each separator and the back arrow changes at least 20 pixels,
 * and its strongest pixel contrasts at least 3:1 with the background beside
 * it. The icons are thin glyphs, so most of their pixels are antialiased
 * edges.
 */
export async function expectIconsContrast(page, variant) {
  await page.setViewportSize(fullViewport);
  await iconsLoaded(page);
  const all = page.locator(items);
  for (const [index, label] of trails[variant].links.entries())
    await expectPaintContrast(
      page,
      all.nth(index),
      hideSeparatorAfter(index),
      `The separator after "${label}"`,
      { glyph: true },
    );
  await page.setViewportSize(narrowViewport);
  await iconsLoaded(page);
  await expectPaintContrast(
    page,
    page.locator(parentLink),
    hideBackArrow,
    "The back arrow",
    { glyph: true },
  );
}
