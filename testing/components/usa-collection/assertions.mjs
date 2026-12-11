import { expect } from "vitest";
import {
  expectFocusRingContrast,
  expectFocusRingPainted,
  expectUnderlinePainted,
  rgb,
} from "#support/color.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { capture } from "#support/pixels.mjs";
import {
  layouts,
  links,
  walkLinks,
} from "#components/usa-collection/collection.mjs";

export const viewports = [{ width: 1280, height: 900 }, narrowViewport];

/**
 * Scenario: at 1280px and at 320px, Tab from the sentinel before the
 * collection through every title link, reading the pixels where each focus
 * ring sits.
 * Expected: every title link paints its focus ring color on all four sides
 * of its box. A wrapped title's ring follows its lines, so each side needs
 * only part of its length.
 */
export async function expectFocusPaintedOnEveryLink(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await walkLinks(page, variant, (index) =>
      expectFocusRingPainted(page, page.locator(links).nth(index)),
    );
  }
}

/**
 * Scenario: at 1280px and at 320px, Tab through every title link, comparing
 * the viewport before and after each Tab, and measure the links shown on one
 * line or, with `wrapped`, those wrapped onto several lines.
 * Expected: the ring focus paints contrasts at least 3:1 with every
 * prevalent color beside it, inside and outside.
 */
export async function expectFocusRingContrastOnEveryLink(
  page,
  variant,
  { wrapped },
) {
  const measured = [];
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await walkLinks(
      page,
      variant,
      async (index, before) => {
        const { color, lines } = await page
          .locator(links)
          .nth(index)
          .evaluate((link) => ({
            color: getComputedStyle(link).outlineColor,
            lines: link.getClientRects().length,
          }));
        if (lines > 1 !== wrapped) return;
        measured.push(index);
        expectFocusRingContrast(before, await capture(page), rgb(color));
      },
      { unfocusedShots: true },
    );
  }
  expect(
    measured.length,
    wrapped ? "Wrapped title links" : "One-line title links",
  ).toBeGreaterThan(0);
}

/**
 * Scenario: at 1280px and at 320px, with the pointer away from the
 * collection, read the pixels under each title link, then hover each one and
 * read them again when `hovered` is on.
 * Expected: each title link paints an unbroken underline across its widest
 * line, so it is told apart from the surrounding text without color.
 */
export async function expectLinksUnderlined(page, variant, { hovered }) {
  const all = page.locator(links);
  expect(await all.count(), "Title links").toBe(layouts[variant].length);
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.mouse.move(0, 0);
    for (const [index, { title }] of layouts[variant].entries()) {
      const link = all.nth(index);
      await expectUnderlinePainted(page, link, `Title link "${title}"`);
      if (!hovered) continue;
      await link.hover();
      await expectUnderlinePainted(page, link, `Hovered title link "${title}"`);
      await page.mouse.move(0, 0);
    }
  }
}
