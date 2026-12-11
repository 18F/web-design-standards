// Proves the WCAG 2.5.8 predicate: a covered center always fails, an
// uncovered 24px square passes, and an undersized target passes only when its
// box is uncovered and its 24px circle is clear of every neighbor. Proves the
// inline exception too: a link passes only inline among other words, no line
// of it taller than the text around it and every line reachable.
import { describe, expect, test } from "vitest";
import { inlineTargetProblems, targetSizeProblems } from "./target-size.mjs";

const measured = (overrides = {}) => ({
  name: "button#target",
  left: 100,
  top: 100,
  width: 16,
  height: 16,
  centerCoveredBy: null,
  boxCoveredBy: null,
  holdsSquare: false,
  neighbors: [],
  ...overrides,
});

const neighbor = (left, width = 16) => ({
  name: "button#neighbor",
  left,
  top: 100,
  width,
  height: 16,
});

describe("target size predicate", () => {
  test("passes a target that holds an uncovered 24px square", () => {
    const target = measured({
      width: 40,
      height: 40,
      holdsSquare: true,
      neighbors: [neighbor(140)],
    });
    expect(targetSizeProblems(target)).toEqual([]);
  });

  test("fails a target covered at its center, whatever its size", () => {
    const target = measured({
      width: 40,
      height: 40,
      holdsSquare: true,
      centerCoveredBy: "span#overlay",
      boxCoveredBy: "span#overlay",
    });
    expect(targetSizeProblems(target)).toEqual([
      "is covered at its center by span#overlay",
    ]);
  });

  test("passes an isolated undersized target by the spacing exception", () => {
    expect(targetSizeProblems(measured())).toEqual([]);
  });

  test("fails an undersized target when spacing is not allowed", () => {
    expect(targetSizeProblems(measured(), { spacing: false })).toEqual([
      "holds no uncovered 24x24 square",
    ]);
  });

  test("fails an undersized target whose box is partly covered", () => {
    const target = measured({ boxCoveredBy: "span#overlay" });
    expect(targetSizeProblems(target)).toEqual([
      "holds no uncovered 24x24 square and is partly covered by span#overlay, so its box is not its target",
    ]);
  });

  test("fails when the 24px circle meets a full-size neighbor's box", () => {
    // Center x is 108, so the circle reaches 120; the neighbor starts at 119.
    const target = measured({ neighbors: [neighbor(119, 30)] });
    expect(targetSizeProblems(target)).toEqual([
      "holds no uncovered 24x24 square and its 24px circle meets button#neighbor",
    ]);
  });

  test("passes when a full-size neighbor's box starts where the circle ends", () => {
    const target = measured({ neighbors: [neighbor(120, 30)] });
    expect(targetSizeProblems(target)).toEqual([]);
  });

  test("fails when the circle meets an undersized neighbor's circle", () => {
    // Centers 23px apart: the boxes are clear of each circle, the circles meet.
    const target = measured({ neighbors: [neighbor(123)] });
    expect(targetSizeProblems(target)).toEqual([
      "holds no uncovered 24x24 square and its 24px circle meets the circle of button#neighbor",
    ]);
  });

  test("passes when undersized centers are 24px apart", () => {
    const target = measured({ neighbors: [neighbor(124)] });
    expect(targetSizeProblems(target)).toEqual([]);
  });
});

const inline = (overrides = {}) => ({
  name: 'a.usa-link "Read more" at 320px',
  display: "inline",
  block: "p.usa-alert__text",
  words: true,
  textHeight: 24,
  lines: [
    { height: 24, coveredBy: null },
    { height: 24, coveredBy: null },
  ],
  ...overrides,
});

describe("inline target predicate", () => {
  test("passes an inline link among words with lines as tall as its text", () => {
    expect(inlineTargetProblems(inline())).toEqual([]);
  });

  test("passes a line within half a pixel of the text height", () => {
    const target = inline({ lines: [{ height: 24.5, coveredBy: null }] });
    expect(inlineTargetProblems(target)).toEqual([]);
  });

  test("fails a link laid out as a block", () => {
    expect(inlineTargetProblems(inline({ display: "block" }))).toEqual([
      "is laid out block",
    ]);
  });

  test("fails a link with no other words in its block", () => {
    expect(inlineTargetProblems(inline({ words: false }))).toEqual([
      "has no other words in its p.usa-alert__text",
    ]);
  });

  test("fails each line taller than the text around it", () => {
    const target = inline({
      lines: [
        { height: 24, coveredBy: null },
        { height: 40, coveredBy: null },
      ],
    });
    expect(inlineTargetProblems(target)).toEqual([
      "line 2 is 40.0px tall, taller than the 24.0px text around it",
    ]);
  });

  test("fails each line the pointer cannot reach at its center", () => {
    const target = inline({
      lines: [
        { height: 24, coveredBy: "div.overlay" },
        { height: 24, coveredBy: null },
      ],
    });
    expect(inlineTargetProblems(target)).toEqual([
      "is covered at the center of line 1 by div.overlay",
    ]);
  });

  test("leaves out the lines the pointer cannot reach when reach is false", () => {
    const target = inline({
      words: false,
      lines: [{ height: 24, coveredBy: "div.overlay" }],
    });
    expect(inlineTargetProblems(target, { reach: false })).toEqual([
      "has no other words in its p.usa-alert__text",
    ]);
    expect(
      inlineTargetProblems(inline({ lines: target.lines }), { reach: false }),
    ).toEqual([]);
  });
});
