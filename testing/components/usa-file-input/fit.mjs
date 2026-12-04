import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";

/**
 * Every text block the file input shows in its current state, except the type
 * error: the label, hint and error message, then the two instruction phrases
 * before a selection, or the preview heading and one preview per file after
 * one. The phrases stand in for the instructions box, whose bottom padding
 * holds the type error by design.
 */
const textSelector = [
  ".usa-label",
  ".usa-hint",
  ".usa-error-message",
  ".usa-file-input__instructions:not([hidden]) > span",
  ".usa-file-input__preview-heading",
  ".usa-file-input__preview",
].join(", ");

/**
 * The type error's 1.15 line height is shorter than the font's content
 * height, so the shared check reports its text outside its own box, and it
 * ignores the pointer, so a hit test cannot show it uncovered. It paints above
 * the drop target (z-index 3).
 */
const typeErrorSelector = ".usa-file-input__accepted-files-message";

/**
 * Problems with each type error: hidden, text wider than its box, cut by an
 * ancestor that clips overflow, or overlapping an instruction phrase.
 */
const typeErrorProblems = (page) =>
  page.locator(typeErrorSelector).evaluateAll((messages) => {
    const phrases = Array.from(
      document.querySelectorAll(
        ".usa-file-input__instructions:not([hidden]) > span",
      ),
    );
    const overlaps = (first, second) =>
      Math.min(first.right, second.right) - Math.max(first.left, second.left) >
        1 &&
      Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) >
        1;
    return messages.flatMap((message) => {
      const problems = [];
      const box = message.getBoundingClientRect();
      if (
        box.width <= 0 ||
        box.height <= 0 ||
        !message.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        })
      )
        problems.push("The type error is hidden");
      const range = document.createRange();
      range.selectNodeContents(message);
      for (const rect of range.getClientRects())
        if (rect.left < box.left - 1 || rect.right > box.right + 1)
          problems.push("The type error's text runs wider than its box");
      for (
        let ancestor = message.parentElement;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        const style = getComputedStyle(ancestor);
        const edges = ancestor.getBoundingClientRect();
        if (
          (["hidden", "clip"].includes(style.overflowX) &&
            (box.left < edges.left - 1 || box.right > edges.right + 1)) ||
          (["hidden", "clip"].includes(style.overflowY) &&
            (box.top < edges.top - 1 || box.bottom > edges.bottom + 1))
        )
          problems.push(`The type error is clipped by ${ancestor.tagName}`);
      }
      for (const phrase of phrases)
        if (overlaps(box, phrase.getBoundingClientRect()))
          problems.push(`The type error overlaps "${phrase.textContent}"`);
      return problems;
    });
  });

/**
 * The input's `count` text blocks and its `typeErrors` are painted, uncut, not
 * overlapping and inside the viewport, the drop target and input sit inside
 * the viewport width, and the page never scrolls horizontally.
 */
export async function expectTextAndInputFit(
  page,
  count,
  { typeErrors = 0 } = {},
) {
  await expectInsideViewport(page, {
    selector: `${textSelector}, ${typeErrorSelector}, .usa-file-input__target, .usa-file-input__input`,
  });
  await expectLabelsFit(page, {
    selector: textSelector,
    noun: "File input",
    count,
  });
  expect(await page.locator(typeErrorSelector).count()).toBe(typeErrors);
  const problems = await typeErrorProblems(page);
  expect(problems, problems.join("\n")).toEqual([]);
}
