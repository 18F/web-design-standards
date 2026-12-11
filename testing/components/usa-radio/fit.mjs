import { expect } from "vitest";
import { expectLabelsFit } from "#support/layout.mjs";

/**
 * Every radio label is painted, unclipped, clear of the others and inside the
 * viewport.
 */
export const expectRadioLabelsFit = (page) =>
  expectLabelsFit(page, { selector: ".usa-radio__label", noun: "Radio" });

/**
 * The legend, hint, labels and error message of the consumer validation
 * example are painted, unclipped and clear of each other, and the page needs
 * no horizontal scrolling. `count` is the number of text blocks the fixture
 * must show.
 */
export const expectTextBlocksFit = (page, count) =>
  expectLabelsFit(page, {
    selector: ".usa-legend, #radio-hint, .usa-radio__label, #radio-error",
    noun: "Radio group text",
    count,
  });

/** No radio circle, with its 2px boundary, covers any of its label text. */
export async function expectIndicatorsClearOfText(page) {
  const problems = await page
    .locator(".usa-radio__label")
    .evaluateAll((labels) => {
      const found = [];
      for (const [index, label] of labels.entries()) {
        const bounds = label.getBoundingClientRect();
        const style = getComputedStyle(label);
        const circle = getComputedStyle(label, "::before");
        const left =
          bounds.left +
          Number.parseFloat(style.borderLeftWidth) +
          Number.parseFloat(circle.left) +
          Number.parseFloat(circle.marginLeft) -
          2;
        const top =
          bounds.top +
          Number.parseFloat(style.borderTopWidth) +
          Number.parseFloat(circle.top) +
          Number.parseFloat(circle.marginTop) -
          2;
        const right = left + Number.parseFloat(circle.width) + 4;
        const bottom = top + Number.parseFloat(circle.height) + 4;
        const walker = document.createTreeWalker(
          label,
          window.NodeFilter.SHOW_TEXT,
        );
        let fragments = 0;
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of range.getClientRects()) {
            fragments += 1;
            if (
              Math.min(right, rect.right) - Math.max(left, rect.left) > 0 &&
              Math.min(bottom, rect.bottom) - Math.max(top, rect.top) > 0
            )
              found.push(`Circle ${index + 1} covers its label text`);
          }
        }
        if (!fragments) found.push(`Label ${index + 1} has no painted text`);
      }
      return { count: labels.length, found };
    });
  expect(problems.count).toBe(4);
  expect(problems.found, problems.found.join("\n")).toEqual([]);
}
