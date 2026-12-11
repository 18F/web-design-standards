import { describe, expect, test } from "vitest";
import { reachedEnd, spokenHeadings } from "#components/usa-prose/speech.mjs";

/**
 * Controls for the speech parser the native heading check relies on.
 * Scenario: phrase logs of the screen reader cursor walking the sample, one
 * step per cursor action.
 * Expected: only a heading spoken with its own text and level is read as that
 * heading, never one assembled from the role word or a longer heading, and
 * only speech of the after-control ends the walk.
 */
describe("spoken headings", { tags: ["control"] }, () => {
  const nvda = [
    ["heading level 3 Spacing"],
    ["heading level 1 Page heading"],
    ["Great Smoky Mountains National Park straddles the border"],
    ["heading level 2 Section heading"],
    ["heading level 3 Section of the page"],
    ["The sprawling landscape encompasses lush forests"],
    ["heading level 4 Subsection of the page"],
    ["World renowned for its diversity of plant and animal life"],
    ["heading level 5 Subsection of the page"],
  ];
  const voiceOver = [
    ["Spacing, heading level 3"],
    ["Page heading, heading level 1"],
    ["Great Smoky Mountains National Park straddles the border"],
    ["Section heading, heading level 2"],
    ["Section of the page, heading level 3"],
    ["The sprawling landscape encompasses lush forests"],
    ["Subsection of the page, heading level 4"],
    ["World renowned for its diversity of plant and animal life"],
    ["Subsection of the page, heading level 5"],
  ];
  const outline = [
    { name: "Page heading", level: 1 },
    { name: "Section heading", level: 2 },
    { name: "Section of the page", level: 3 },
    { name: "Subsection of the page", level: 4 },
    { name: "Subsection of the page", level: 5 },
  ];

  test("[PR-N01] Each NVDA and VoiceOver heading walk passes the spoken heading check", () => {
    expect(spokenHeadings(nvda)).toEqual(outline);
    expect(spokenHeadings(voiceOver)).toEqual(outline);
  });

  test("[PR-N01] A heading spoken without its level fails the spoken heading check", () => {
    const unleveled = nvda.with(1, ["Page heading"]);
    expect(spokenHeadings(unleveled)[0]).toEqual({
      name: "Page heading",
      level: null,
    });
    expect(spokenHeadings(unleveled)).not.toEqual(outline);
  });

  test("[PR-N01] A longer heading that contains the level 3 heading's text fails the spoken heading check", () => {
    const longer = nvda.with(4, ["heading level 3 Subsection of the page"]);
    expect(spokenHeadings(longer)[2]).toEqual({
      name: "Subsection of the page",
      level: 3,
    });
    expect(spokenHeadings(longer)).not.toEqual(outline);
  });

  test("[PR-N01] A level 4 heading in place of the level 5 heading fails the spoken heading check", () => {
    const repeated = voiceOver.with(-1, [
      "Subsection of the page, heading level 4",
    ]);
    expect(spokenHeadings(repeated).at(-1)).toEqual({
      name: "Subsection of the page",
      level: 4,
    });
    expect(spokenHeadings(repeated)).not.toEqual(outline);
  });

  test("[PR-N01] Heading text completed by the role word fails the spoken heading check", () => {
    expect(spokenHeadings([["Page, heading level 1"]])).toEqual([]);
    expect(spokenHeadings([["heading level 2 Section"]])).toEqual([]);
  });

  test("[PR-N01] The end check accepts speech that reaches the after-control and rejects speech before it", () => {
    expect(reachedEnd(nvda)).toBe(false);
    expect(reachedEnd([...nvda, ["After prose examples, button"]])).toBe(true);
  });
});
