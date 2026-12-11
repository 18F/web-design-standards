import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import {
  examples,
  headingParts,
  isWide,
  labels,
  segments,
} from "#components/usa-step-indicator/steps.mjs";

const headingText = ".usa-step-indicator__heading-text";
const shownText = "[data-shown-text]";

/**
 * Wraps the shown text of the heading label and of each step label in an
 * unstyled span, which does not change layout, so the shared fit check
 * measures only the text a sighted reader sees. Both labels set
 * line-height 1.1, so each line's text box reaches about 2px above and 1px
 * below the line it sits on, which the check would report as text outside
 * the label although nothing clips it. A step label also holds its status
 * text, which .usa-sr-only places 999em off screen by design. The
 * clipping, overlap, paint and scrolling checks still run on the wrapped
 * text.
 */
async function markShownText(page) {
  await page.locator(`${headingText}, ${labels}`).evaluateAll((elements) => {
    for (const element of elements) {
      if (element.querySelector(":scope > [data-shown-text]")) continue;
      const text = [...element.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
      );
      const span = document.createElement("span");
      span.dataset.shownText = "";
      text.replaceWith(span);
      span.append(text);
    }
  });
}

/**
 * Measures each segment's numbered counter (its ::before circle) from the
 * segment's box and the circle's computed offsets and size, and returns a
 * problem for each counter that runs past its segment's sides, overlaps the
 * next counter or its own label's shown text, or whose number's line is
 * taller than its circle. A circle reaches above its segment's box by
 * design, so only its sides are held to the segment.
 */
const counterProblems = (page) =>
  page.locator(segments).evaluateAll((items) => {
    const circles = items.map((item) => {
      const box = item.getBoundingClientRect();
      const style = getComputedStyle(item, "::before");
      const left = box.left + Number.parseFloat(style.left);
      const top = box.top + Number.parseFloat(style.top);
      const fontSize = Number.parseFloat(style.fontSize);
      const lineHeight = style.lineHeight.endsWith("px")
        ? Number.parseFloat(style.lineHeight)
        : style.lineHeight === "normal"
          ? fontSize * 1.2
          : Number.parseFloat(style.lineHeight) * fontSize;
      return {
        segment: box,
        left,
        right: left + Number.parseFloat(style.width),
        top,
        bottom: top + Number.parseFloat(style.height),
        height: Number.parseFloat(style.height),
        lineHeight,
        text: [
          ...(item.querySelector("[data-shown-text]")?.getClientRects() ?? []),
        ],
      };
    });
    return circles.flatMap((circle, index) => {
      const problems = [];
      const step = index + 1;
      if (
        circle.left < circle.segment.left - 1 ||
        circle.right > circle.segment.right + 1
      )
        problems.push(`Counter ${step} extends past its segment`);
      const next = circles[index + 1];
      if (next && circle.right > next.left + 1)
        problems.push(`Counter ${step} overlaps counter ${step + 1}`);
      if (
        circle.text.some(
          (rect) =>
            rect.left < circle.right - 1 &&
            rect.right > circle.left + 1 &&
            rect.top < circle.bottom - 1 &&
            rect.bottom > circle.top + 1,
        )
      )
        problems.push(`Counter ${step} overlaps its label`);
      if (circle.lineHeight > circle.height + 1)
        problems.push(
          `Counter ${step} number line ${circle.lineHeight.toFixed(1)}px is taller than its ${circle.height.toFixed(1)}px circle`,
        );
      return problems;
    });
  });

/**
 * Asserts that every segment lies inside the viewport, and that the
 * heading's step number, step total and label are painted, unclipped, clear
 * of each other and inside the viewport without horizontal scrolling. Where
 * labels show, each label's shown text is also painted, unclipped, clear of
 * the other labels and inside its own segment. Where counters show, each
 * counter's circle stays within its segment's sides, clear of the next
 * counter and of its label's shown text, and holds its number's line.
 */
export async function expectIndicatorFits(page, variant) {
  const { steps, labeled, counters } = examples[variant];
  const placement = await page.locator(segments).evaluateAll((items) => {
    const width = document.documentElement.clientWidth;
    return {
      count: items.length,
      problems: items.flatMap((item, index) => {
        const box = item.getBoundingClientRect();
        return box.left < -1 || box.right > width + 1
          ? [
              `Segment ${index + 1} spans ${Math.round(box.left)} to ${Math.round(box.right)}px of ${width}px`,
            ]
          : [];
      }),
    };
  });
  expect(placement.count, "Segments").toBe(steps.length);
  expect(
    placement.problems,
    `Problems: ${placement.problems.join("; ")}`,
  ).toEqual([]);
  await expectInsideViewport(page, { selector: headingParts, count: 3 });
  await markShownText(page);
  await expectLabelsFit(page, {
    selector: `.usa-step-indicator__current-step, .usa-step-indicator__total-steps, ${headingText} > ${shownText}`,
    noun: "Step indicator",
    count: 3,
  });
  if (!(await isWide(page))) return;
  if (counters) {
    const problems = await counterProblems(page);
    expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
  }
  if (!labeled) return;
  await expectLabelsFit(page, {
    selector: `${labels} > ${shownText}`,
    noun: "Step indicator",
    count: steps.length,
  });
  const spills = await page.locator(segments).evaluateAll((items) =>
    items.flatMap((item, index) => {
      const box = item.getBoundingClientRect();
      const text = item.querySelector("[data-shown-text]");
      return [...text.getClientRects()].some(
        (rect) => rect.left < box.left - 1 || rect.right > box.right + 1,
      )
        ? [`Label ${index + 1} text extends past its segment`]
        : [];
    }),
  );
  expect(spills, `Problems: ${spills.join("; ")}`).toEqual([]);
}

/**
 * Replaces the heading's step label with one long enough to wrap onto
 * several lines at 320px.
 */
export async function lengthenHeading(page) {
  await page.locator(".usa-step-indicator__heading-text").evaluate((text) => {
    text.textContent =
      "Supporting documents for every member of the household who is applying";
  });
}
