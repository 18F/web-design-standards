import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { capture } from "#support/pixels.mjs";
import { buttons } from "#components/usa-accordion/assertions.mjs";
import { iconBounds } from "#components/usa-accordion/paint.mjs";

/**
 * Button titles and the open panel's text are painted, unclipped, clear of
 * each other and inside the viewport. The viewport check runs last: text that
 * overflows its button also leaves the viewport, and the label check names
 * that cause more precisely.
 */
export async function expectAccordionFits(page) {
  await expectLabelsFit(page, {
    selector: ".usa-accordion__button",
    noun: "Accordion",
    count: 5,
  });
  await expectLabelsFit(page, {
    selector: ".usa-accordion__content:not([hidden])",
    noun: "Accordion",
    count: 1,
  });
  await expectInsideViewport(page, {
    selector: ".usa-accordion__button, .usa-accordion__content:not([hidden])",
  });
}

/** Viewport rectangles of every line of text in a button. */
const textRects = (button) =>
  button.evaluate((element) => {
    const rects = [];
    const walker = document.createTreeWalker(
      element,
      window.NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects())
        if (rect.width > 0 && rect.height > 0)
          rects.push({
            left: rect.left,
            right: rect.right,
            top: rect.top,
            bottom: rect.bottom,
          });
    }
    return rects;
  });

const overlaps = (first, second) =>
  Math.min(first.right, second.right) - Math.max(first.left, second.left) > 0 &&
  Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > 0;

/**
 * No line of any button's text overlaps the painted icon. `screenshot` takes
 * the page and a viewport clip and returns a PNG with one image pixel per px.
 */
export async function expectIconsClearOfText(
  page,
  { screenshot = capture } = {},
) {
  const all = await buttons(page).all();
  expect(all, "Buttons").toHaveLength(5);
  for (const [index, button] of all.entries()) {
    const icon = await iconBounds(page, button, screenshot);
    const rects = await textRects(button);
    expect(rects.length, `Button ${index + 1} text lines`).toBeGreaterThan(0);
    for (const rect of rects)
      expect(
        overlaps(rect, icon),
        `Button ${index + 1} text ${JSON.stringify(rect)} must not overlap its icon ${JSON.stringify(icon)}`,
      ).toBe(false);
  }
}
