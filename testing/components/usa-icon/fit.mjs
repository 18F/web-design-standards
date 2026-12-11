import { expect } from "vitest";
import { expectBlockTextFits } from "#support/layout.mjs";
import { exampleIcons } from "#components/usa-icon/paint.mjs";

/**
 * Each story's text blocks: the gallery's filter label, its count and hint
 * and each tile, which holds its icon name and its copied message; the sizes
 * story's paragraphs, the table caption and each header and code cell.
 */
const storyText = {
  default: {
    selector: "#icon-example :is(label, p, .icon-example)",
    count: 245,
  },
  sizes: {
    selector: "#icon-example :is(p, caption, th, td:has(code))",
    count: 28,
  },
};

/**
 * Scenario: measure the text of the `variant` story.
 * Expected: each text block is painted and visible, its text stays within
 * the block's width and unclipped, overlaps no other block's text and lies
 * inside the viewport or in a horizontal scroll container that does, and the
 * page does not scroll horizontally. A data table may scroll in two
 * dimensions, but only inside its own container, since USWDS hides the
 * page's horizontal overflow.
 */
export const expectStoryTextFits = (page, variant) =>
  expectBlockTextFits(page, {
    ...storyText[variant],
    noun: "Icon",
    scrollContainers: true,
  });

/**
 * Scenario: measure every icon in the example and each ancestor that clips
 * its overflow.
 * Expected: there are `count` icons, and each is 1em square of its own text,
 * or N times 0.5rem square with `usa-icon--size-N`, so it stays sized to its
 * text or its size class, lies inside the viewport's width and lies inside
 * every ancestor that clips its overflow.
 */
export async function expectIconsFit(page, count) {
  const { icons, problems } = await exampleIcons(page).evaluateAll(
    (elements) => {
      const tolerance = 0.5;
      const round = (value) => Math.round(value * 10) / 10;
      const root = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      const viewport = document.documentElement.clientWidth;
      const outside = (box, clip, axis) =>
        axis === "x"
          ? box.left < clip.left - tolerance ||
            box.right > clip.right + tolerance
          : box.top < clip.top - tolerance ||
            box.bottom > clip.bottom + tolerance;
      const found = [];
      for (const [index, icon] of elements.entries()) {
        const label = `Icon ${index + 1}`;
        const box = icon.getBoundingClientRect();
        const modifier = /\busa-icon--size-(\d+)\b/.exec(
          icon.getAttribute("class"),
        );
        const size = modifier
          ? (Number(modifier[1]) * root) / 2
          : Number.parseFloat(getComputedStyle(icon).fontSize);
        if (
          Math.abs(box.width - size) > tolerance ||
          Math.abs(box.height - size) > tolerance
        )
          found.push(
            `${label} is ${round(box.width)} by ${round(box.height)}px, not ${round(size)}px`,
          );
        if (outside(box, { left: 0, right: viewport }, "x"))
          found.push(`${label} runs outside the viewport`);
        for (
          let ancestor = icon.parentElement;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          const style = getComputedStyle(ancestor);
          const clip = ancestor.getBoundingClientRect();
          if (
            (style.overflowX !== "visible" && outside(box, clip, "x")) ||
            (style.overflowY !== "visible" && outside(box, clip, "y"))
          )
            found.push(`${label} is cut off by ${ancestor.tagName}`);
        }
      }
      return { icons: elements.length, problems: found };
    },
  );
  expect(icons, "Icons").toBe(count);
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}
