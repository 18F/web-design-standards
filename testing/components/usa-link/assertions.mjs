import { expect } from "vitest";
import {
  expectFocusPaintedThroughLinks,
  expectPaintContrast,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import {
  layouts,
  links,
  sentenceSelector,
  viewports,
  walkLinks,
} from "#components/usa-link/links.mjs";

/**
 * Scenario: at each of `sizes` (1280px and 320px by default), Tab from the
 * sentinel before the example through every link, comparing screenshots
 * before and after each Tab.
 * Expected: every link paints its focus ring color on all four sides, or,
 * when it wraps, across both ends of every line, above its first line and
 * below its last. Each failure starts with the viewport width.
 */
export async function expectFocusPaintedOnEveryLink(
  page,
  variant,
  sizes = viewports,
) {
  await expectFocusPaintedThroughLinks(
    page,
    layouts[variant].map(({ label }) => label),
    sizes,
    {
      walk: { name: "link", selector: links },
      paint: async () => ({ lineEnds: true }),
    },
  );
}

/**
 * The outline sits on the link's box at offset 0, where its bottom edge
 * would pass for an underline, so the underline is read with it removed.
 * Forced colors replace an outline's color but keep its style, so the style
 * is what removes it. The outline is not part of the claim: the focus checks
 * measure it.
 */
const hideOutline = "#link-example a { outline-style: none !important; }";

/**
 * Scenario: at 1280px, where no shipped link wraps, screenshot each link
 * idle, hovered and pressed with the mouse, and focused with the keyboard.
 * The press is released off the link, so nothing is activated.
 * Expected: an underline runs across each link's text in every state, so a
 * link is told apart from the words around it without relying on color.
 */
export async function expectUnderlinedInEachState(page, variant) {
  await page.setViewportSize(viewports[0]);
  const style = await page.addStyleTag({ content: hideOutline });
  const all = page.locator(links);
  const layout = layouts[variant];
  expect(await all.count(), "Links").toBe(layout.length);
  for (const [index, { label }] of layout.entries()) {
    const link = all.nth(index);
    await expectUnderlinePainted(page, link, `"${label}" idle`);
    await link.hover();
    await expectUnderlinePainted(page, link, `"${label}" hovered`);
    await page.mouse.down();
    await expectUnderlinePainted(page, link, `"${label}" pressed`);
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }
  await walkLinks(page, variant, (index) =>
    expectUnderlinePainted(
      page,
      all.nth(index),
      `"${layout[index].label}" focused`,
    ),
  );
  await style.evaluate((element) => element.remove());
}

/**
 * Scenario: at each of `sizes` (1280px and 320px by default), hide the icon
 * after each external link and compare the pixels.
 * Expected: the icon paints at least 20 pixels, the darkest or lightest of
 * which contrasts at least 3:1 with what shows behind it, so the mark that
 * says a link leaves the site stays visible.
 */
export async function expectExternalIconsPainted(
  page,
  variant,
  sizes = viewports,
) {
  const all = page.locator(links);
  const layout = layouts[variant];
  expect(
    layout.filter(({ external }) => external).length,
    "External links",
  ).toBeGreaterThan(0);
  for (const viewport of sizes) {
    await page.setViewportSize(viewport);
    for (const [index, { external }] of layout.entries()) {
      if (!external) continue;
      await expectPaintContrast(
        page,
        all.nth(index),
        `${await sentenceSelector(page, index)} a::after { visibility: hidden !important; }`,
        `External icon on link ${index + 1} at ${viewport.width}px`,
        { glyph: true },
      );
    }
  }
}

/**
 * Every link and its text stay inside the viewport; each link's text is
 * painted, unclipped and inside its link, links do not overlap, nothing
 * scrolls horizontally, and each external link's icon sits on the line of
 * the word it follows, so the icon is never left alone on a line where it
 * marks nothing.
 */
export async function expectLinksFit(page, variant) {
  const count = layouts[variant].length;
  await expectInsideViewport(page, { selector: links, count });
  await expectLabelsFit(page, { selector: links, noun: "Link", count });
  const lines = await page.locator(links).evaluateAll((elements) =>
    elements.map((link) => {
      const walker = document.createTreeWalker(
        link,
        window.NodeFilter.SHOW_TEXT,
      );
      let last;
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        if (node.textContent.trim()) last = node;
      const end = last.textContent.trimEnd().length;
      const range = document.createRange();
      range.setStart(last, end - 1);
      range.setEnd(last, end);
      const word = range.getBoundingClientRect();
      const line = [...link.getClientRects()]
        .filter(({ width }) => width > 0)
        .at(-1);
      const middle = word.top + word.height / 2;
      return middle > line.top && middle < line.bottom;
    }),
  );
  for (const [index, { external, label }] of layouts[variant].entries())
    if (external)
      expect(
        lines[index],
        `The icon of link ${index + 1}, "${label}", must stay on the line of its last word`,
      ).toBe(true);
}
