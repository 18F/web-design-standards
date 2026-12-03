import { expect } from "vitest";

// Target Size (Minimum): https://www.w3.org/TR/WCAG22/#target-size-minimum
// A target is the part of an element that takes pointer input, so anything
// painted over the element shrinks it. A target passes when that area holds a
// 24 by 24 CSS px square, or when a 24px circle centered on its box meets no
// other target and no other undersized target's circle. Native disabled
// controls take no pointer input and are not targets.
export const minimumTargetSize = 24;

// The controls a spacing circle can meet, for callers whose other targets are
// every control inside a container.
export const pointerControls =
  'a[href], button, input, select, textarea, [role="option"], [tabindex]:not([tabindex="-1"])';

// Probes stay this far inside a box: Chromium hit-tests fractional boxes up to
// a pixel off at their edges.
const hitTestInset = 2;

/**
 * Scrolls each visible, enabled element of `targets` to the middle of the
 * viewport and hit-tests it there: its center, a 5 by 5 grid over its whole
 * box and every candidate 24px square 4px apart. Each result names what
 * covers the center or the box, if anything, and carries the boxes of the
 * visible, enabled `others` in the same scroll position, leaving out the
 * target itself and any element that contains it or that it contains. Pass
 * the results to `targetSizeProblems`.
 */
export async function measureTargets(targets, { others = targets } = {}) {
  const otherElements = await others.elementHandles();
  try {
    return await targets.evaluateAll(
      (elements, { neighbors, minimum, inset }) => {
        // WebKit's checkVisibility is false for every option of a list box
        // select, though it paints, sizes and hit-tests each row as the
        // option, so such an option is as visible as its select.
        const visibilityOwner = (element) => {
          const list =
            element.tagName === "OPTION" && element.closest("select");
          return list && (list.multiple || list.size > 1) ? list : element;
        };
        const isTarget = (element) => {
          const rect = element.getBoundingClientRect();
          const disabled =
            element.matches(":disabled") ||
            (element.tagName === "LABEL" && Boolean(element.control?.disabled));
          return (
            rect.width > 1 &&
            rect.height > 1 &&
            !disabled &&
            visibilityOwner(element).checkVisibility({
              visibilityProperty: true,
              opacityProperty: true,
            })
          );
        };
        const nameOf = (element) => {
          const label = (
            element.getAttribute("aria-label") ||
            element.textContent ||
            element.querySelector("img")?.alt ||
            ""
          )
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 40);
          const id = element.id ? `#${element.id}` : "";
          const classes = [...element.classList].map((name) => `.${name}`);
          return `${element.tagName.toLowerCase()}${id}${classes.join("")} "${label}"`;
        };
        const box = ({ left, top, width, height }) => ({
          left,
          top,
          width,
          height,
        });
        const squareStarts = (length) => {
          const starts = [];
          for (let start = 0; start < length - minimum; start += 4)
            starts.push(start);
          return [...starts, length - minimum];
        };
        const squareProbes = [inset, minimum / 2, minimum - inset];
        const gridSteps = [0, 0.25, 0.5, 0.75, 1];
        const candidates = neighbors.filter(isTarget);
        return elements.filter(isTarget).map((target) => {
          target.scrollIntoView({ block: "center", inline: "nearest" });
          const rect = target.getBoundingClientRect();
          // Hit-test in the target's own tree: for a point over a shadow
          // root's content the document returns the root's host.
          const hitAt = (x, y) => target.getRootNode().elementFromPoint(x, y);
          const owns = (x, y) => target.contains(hitAt(x, y));
          const coverAt = (x, y) => {
            const hit = hitAt(x, y);
            if (target.contains(hit)) return null;
            return hit ? nameOf(hit) : "the edge of the viewport";
          };
          const insetX = Math.min(inset, rect.width / 4);
          const insetY = Math.min(inset, rect.height / 4);
          const gridCovers = gridSteps.flatMap((stepX) =>
            gridSteps.map((stepY) =>
              coverAt(
                rect.left + insetX + (rect.width - 2 * insetX) * stepX,
                rect.top + insetY + (rect.height - 2 * insetY) * stepY,
              ),
            ),
          );
          const holdsSquare =
            rect.width >= minimum &&
            rect.height >= minimum &&
            squareStarts(rect.height).some((dy) =>
              squareStarts(rect.width).some((dx) =>
                squareProbes.every((px) =>
                  squareProbes.every((py) =>
                    owns(rect.left + dx + px, rect.top + dy + py),
                  ),
                ),
              ),
            );
          return {
            name: nameOf(target),
            ...box(rect),
            centerCoveredBy: coverAt(
              rect.left + rect.width / 2,
              rect.top + rect.height / 2,
            ),
            boxCoveredBy: gridCovers.find(Boolean) ?? null,
            holdsSquare,
            neighbors: candidates
              .filter(
                (other) => !other.contains(target) && !target.contains(other),
              )
              .map((other) => ({
                name: nameOf(other),
                ...box(other.getBoundingClientRect()),
              })),
          };
        });
      },
      {
        neighbors: otherElements,
        minimum: minimumTargetSize,
        inset: hitTestInset,
      },
    );
  } finally {
    await Promise.all(otherElements.map((handle) => handle.dispose()));
  }
}

const center = ({ left, top, width, height }) => ({
  x: left + width / 2,
  y: top + height / 2,
});

const isUndersized = ({ width, height }) =>
  width < minimumTargetSize || height < minimumTargetSize;

const distanceToBox = (point, { left, top, width, height }) =>
  Math.hypot(
    Math.max(left - point.x, 0, point.x - (left + width)),
    Math.max(top - point.y, 0, point.y - (top + height)),
  );

/**
 * The reasons one `measureTargets` result fails WCAG 2.5.8, or none. The
 * pointer must reach the target at its center. Beyond that the target needs
 * an uncovered 24px square, or, with `spacing`, an uncovered box whose
 * centered 24px circle meets no neighbor's box and no undersized neighbor's
 * circle. Callers that assert the size itself pass `spacing: false`.
 */
export function targetSizeProblems(target, { spacing = true } = {}) {
  const problems = [];
  if (target.centerCoveredBy)
    problems.push(`is covered at its center by ${target.centerCoveredBy}`);
  if (target.holdsSquare) return problems;
  const noSquare = `holds no uncovered ${minimumTargetSize}x${minimumTargetSize} square`;
  if (!spacing) return [...problems, noSquare];
  if (target.boxCoveredBy)
    problems.push(
      `${noSquare} and is partly covered by ${target.boxCoveredBy}, so its box is not its target`,
    );
  const origin = center(target);
  for (const neighbor of target.neighbors) {
    if (distanceToBox(origin, neighbor) < minimumTargetSize / 2)
      problems.push(
        `${noSquare} and its ${minimumTargetSize}px circle meets ${neighbor.name}`,
      );
    else if (
      isUndersized(neighbor) &&
      Math.hypot(origin.x - center(neighbor).x, origin.y - center(neighbor).y) <
        minimumTargetSize
    )
      problems.push(
        `${noSquare} and its ${minimumTargetSize}px circle meets the circle of ${neighbor.name}`,
      );
  }
  return problems;
}

const describeMeasurement = ({ name, left, top, width, height }) =>
  `${name} (${width.toFixed(1)}x${height.toFixed(1)} CSS px at ${left.toFixed(1)},${top.toFixed(1)})`;

/**
 * Expects at least `minimumCount` visible, enabled targets, each meeting WCAG
 * 2.5.8 by size or, with `spacing`, by the spacing exception against
 * `others`. The failure lists every offending target with its measured box.
 * Returns the measurements for callers that check the exact targets.
 */
export async function expectTargetSizeMinimum(
  targets,
  { others = targets, minimumCount = 1, spacing = true } = {},
) {
  const measurements = await measureTargets(targets, { others });
  expect(
    measurements.length,
    "Visible, enabled pointer targets to measure",
  ).toBeGreaterThanOrEqual(minimumCount);
  const problems = measurements.flatMap((measurement) =>
    targetSizeProblems(measurement, { spacing }).map(
      (problem) => `${describeMeasurement(measurement)} ${problem}`,
    ),
  );
  expect(problems, problems.join("\n")).toEqual([]);
  return measurements;
}

/**
 * Scrolls each element of `targets` to the middle of the viewport and
 * measures it as a link in running text: its display, whether the nearest
 * block around it holds other words, the tallest line box of that other
 * text, and the height of each line the target spans with what the pointer
 * hits at that line's center. Pass the results to `inlineTargetProblems`.
 */
export async function measureInlineTargets(targets) {
  return targets.evaluateAll((elements) =>
    elements.map((target) => {
      target.scrollIntoView({ block: "center", inline: "nearest" });
      const describe = (element) =>
        `${element.tagName.toLowerCase()}${[...element.classList].map((name) => `.${name}`).join("")}`;
      let block = target.parentElement;
      while (getComputedStyle(block).display.startsWith("inline"))
        block = block.parentElement;
      const range = document.createRange();
      const walker = document.createTreeWalker(
        block,
        window.NodeFilter.SHOW_TEXT,
      );
      let words = "";
      const textHeights = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (target.contains(node) || !node.data.trim()) continue;
        words += node.data;
        range.selectNodeContents(node);
        for (const rect of range.getClientRects())
          textHeights.push(rect.height);
      }
      return {
        name: `${describe(target)} "${target.textContent.replace(/\s+/g, " ").trim()}" at ${window.innerWidth}px`,
        display: getComputedStyle(target).display,
        block: describe(block),
        words: /\w/.test(words),
        textHeight: Math.max(0, ...textHeights),
        lines: [...target.getClientRects()].map((rect) => {
          const hit = document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
          );
          return {
            height: rect.height,
            coveredBy: target.contains(hit)
              ? null
              : hit
                ? describe(hit)
                : "the edge of the viewport",
          };
        }),
      };
    }),
  );
}

/**
 * The reasons one `measureInlineTargets` result falls outside the inline
 * exception, or none. The target sits in a sentence, so the line height of
 * the text sets its size: it must be laid out inline among other words of
 * its block, no line of it may be more than half a pixel taller than the
 * tallest line of that text, and the pointer must reach it at the center of
 * every line. With `reach` false, only how the target is laid out counts,
 * not whether the pointer reaches each line, for a check that first asks
 * whether a target sits in a sentence at all.
 */
export function inlineTargetProblems(target, { reach = true } = {}) {
  const problems = [];
  if (target.display !== "inline")
    problems.push(`is laid out ${target.display}`);
  if (!target.words) problems.push(`has no other words in its ${target.block}`);
  for (const [index, { height, coveredBy }] of target.lines.entries()) {
    if (height > target.textHeight + 0.5)
      problems.push(
        `line ${index + 1} is ${height.toFixed(1)}px tall, taller than the ${target.textHeight.toFixed(1)}px text around it`,
      );
    if (reach && coveredBy)
      problems.push(
        `is covered at the center of line ${index + 1} by ${coveredBy}`,
      );
  }
  return problems;
}

/**
 * Expects at least `minimumCount` targets, each a link in running text that
 * the inline exception covers, for links whose size the surrounding text
 * sets rather than a 24px square or spacing. The failure lists every
 * offending target. Returns the measurements, whose `lines` give the lines
 * each target spans.
 */
export async function expectInlineTargets(targets, { minimumCount = 1 } = {}) {
  const measurements = await measureInlineTargets(targets);
  expect(
    measurements.length,
    "Inline targets to measure",
  ).toBeGreaterThanOrEqual(minimumCount);
  const problems = measurements.flatMap((measurement) =>
    inlineTargetProblems(measurement).map(
      (problem) => `${measurement.name} ${problem}`,
    ),
  );
  expect(problems, problems.join("\n")).toEqual([]);
  return measurements;
}
