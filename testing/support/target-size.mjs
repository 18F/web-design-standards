import { expect } from "vitest";
import {
  TARGET_SIZE_MINIMUM,
  describeTarget,
  inlineTargetProblems,
  measureInlineTargets,
  measureTargets,
  pointerControls,
  targetSizeProblems,
} from "@onequbitaway/aloud/web/target-size";

// Target Size (Minimum): https://www.w3.org/TR/WCAG22/#target-size-minimum
// A target is the part of an element that takes pointer input, so anything
// painted over the element shrinks it. A target passes when that area holds a
// 24 by 24 CSS px square, or when a 24px circle centered on its box meets no
// other target and no other undersized target's circle. Native disabled
// controls take no pointer input and are not targets. The measurements and
// rules come from Aloud (@onequbitaway/aloud/web/target-size).
export const minimumTargetSize = TARGET_SIZE_MINIMUM;

export {
  inlineTargetProblems,
  measureInlineTargets,
  measureTargets,
  pointerControls,
  targetSizeProblems,
};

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
      (problem) => `${describeTarget(measurement)} ${problem}`,
    ),
  );
  expect(problems, problems.join("\n")).toEqual([]);
  return measurements;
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
