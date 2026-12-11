import { expect } from "vitest";
import { normalizeSpace } from "#support/text.mjs";

// Sub-pixel rounding allowed where one box meets the next.
const edgeTolerance = 1;

// Reads the accessibility tree under `locator` and asserts that the first
// occurrence of each of `texts` comes after the first occurrence of the text
// before it, so a repeat later in the tree cannot satisfy the order. Returns
// the tree for checks on what it must not contain.
export async function expectAriaOrder(locator, texts) {
  const tree = await locator.ariaSnapshot();
  let previous = -1;
  for (const text of texts) {
    const position = tree.indexOf(text);
    expect(
      position,
      `${text} must follow the part before it\nTree: ${tree}`,
    ).toBeGreaterThan(previous);
    previous = position;
  }
  return tree;
}

// Asserts that the elements at `locator` are visible, contain no image, SVG
// or canvas, and read `expected` in order: each element's text with its
// whitespace normalized, or `input#<id>` for a field, which has no text of
// its own. Remove author styles first to check the unstyled page.
export async function expectRealTextInOrder(locator, expected) {
  const texts = await locator.evaluateAll((elements) =>
    elements.map((element) =>
      element.tagName === "INPUT" ? `input#${element.id}` : element.textContent,
    ),
  );
  expect(texts.map(normalizeSpace), "Real text in reading order").toEqual(
    expected,
  );
  expect(
    await locator.locator("img, svg, canvas").count(),
    "Images in the reading order",
  ).toBe(0);
  for (const element of await locator.all())
    expect(await element.isVisible(), "Each element must be visible").toBe(
      true,
    );
}

// Groups the elements at `locator` into visual lines (elements whose vertical
// extents overlap), orders lines top to bottom and elements left to right,
// and asserts that this reading order matches DOM order. Elements hidden with
// display: none are skipped: they are neither shown nor read, and an element
// without text is named by its aria-label. `count`, when given, is the
// expected number of shown elements and `lines` the expected number on each
// visual line, which proves the layout CSS actually applied.
export async function expectReadingOrder(locator, { count, lines }) {
  const sequence = await locator.evaluateAll((elements, tolerance) => {
    const blocks = elements
      .filter((element) => element.getClientRects().length > 0)
      .map((element) => ({
        text: (element.textContent.trim() || element.getAttribute("aria-label"))
          .replace(/\s+/g, " ")
          .slice(0, 60),
        box: element.getBoundingClientRect(),
      }));
    const visualLines = [];
    for (const block of [...blocks].sort((a, b) => a.box.top - b.box.top)) {
      const line = visualLines.at(-1);
      if (line && block.box.top < line.bottom - tolerance) {
        line.blocks.push(block);
        line.bottom = Math.max(line.bottom, block.box.bottom);
      } else {
        visualLines.push({ blocks: [block], bottom: block.box.bottom });
      }
    }
    return {
      dom: blocks.map((block) => block.text),
      visual: visualLines.flatMap((line) =>
        line.blocks
          .sort((a, b) => a.box.left - b.box.left)
          .map((block) => block.text),
      ),
      lines: visualLines.map((line) => line.blocks.length),
    };
  }, edgeTolerance);
  if (count !== undefined)
    expect(sequence.dom, "Shown block count").toHaveLength(count);
  expect(sequence.lines, "Blocks per visual line").toEqual(lines);
  expect(
    sequence.visual,
    "Blocks must be shown in the order they are read",
  ).toEqual(sequence.dom);
}

// Asserts that each of `boxes` ({ x, y, width, height }, in reading order)
// is shown after the one before it: entirely to its right or entirely below
// it, or with `stacked`, entirely below it. Every problem is reported,
// labelled with `description`.
export function expectFlowOrder(boxes, { description, stacked = false }) {
  const problems = [];
  for (let index = 1; index < boxes.length; index += 1) {
    const previous = boxes[index - 1];
    const current = boxes[index];
    const below = current.y >= previous.y + previous.height - edgeTolerance;
    const rightOf = current.x >= previous.x + previous.width - edgeTolerance;
    if (stacked && !below)
      problems.push(
        `${description}: item ${index + 1} is not below item ${index}`,
      );
    else if (!stacked && !below && !rightOf)
      problems.push(
        `${description}: item ${index + 1} is neither right of nor below item ${index}`,
      );
  }
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}
