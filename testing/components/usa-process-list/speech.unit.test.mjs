import { describe, expect, test } from "vitest";
import { segmentAwaitsInteraction } from "#support/native/speech.mjs";
import {
  announcesStepList,
  numbersBeforeTitles,
  processListSpeech,
} from "#components/usa-process-list/speech.mjs";

const titles = [
  "Start a process",
  "Proceed to the second step",
  "Complete the step-by-step process",
];

/**
 * Negative controls for the speech parsers the native process list checks
 * rely on.
 * Scenario: phrase logs with and without a list role and a count of three
 * ahead of the first title.
 * Expected: only a list role spoken with a count of three before the first
 * step passes, never the first step's nested list or the fixture text.
 */
describe("step list announcement", { tags: ["control"] }, () => {
  test("[PL-N01] Each NVDA and VoiceOver list announcement passes the step list announcement check", () => {
    expect(
      announcesStepList(
        ["list with 3 items", "1", "heading level 4, Start a process"],
        titles[0],
      ),
    ).toBe(true);
    expect(
      announcesStepList(
        ["list, 3 items", "1, Start a process, heading level 4"],
        titles[0],
      ),
    ).toBe(true);
  });

  test("[PL-N01] A nested list announced after the first title fails the step list announcement check", () => {
    expect(
      announcesStepList(
        [
          "1",
          "heading level 4, Start a process",
          "Lorem ipsum dolor sit amet.",
          "list with 3 items",
          "bullet Lorem ipsum",
        ],
        titles[0],
      ),
    ).toBe(false);
  });

  test("[PL-N01] A list announcement joined across removed fixture text fails the step list announcement check", () => {
    expect(
      announcesStepList(
        ["list Before process lists 3 items", "1 Start a process"],
        titles[0],
      ),
    ).toBe(false);
  });

  test("[PL-N01] Empty speech or a list with another count fails the step list announcement check", () => {
    expect(announcesStepList([], titles[0])).toBe(false);
    expect(
      announcesStepList(["list 2 items", "1 Start a process"], titles[0]),
    ).toBe(false);
  });
});

/**
 * Scenario: phrase logs of the three steps with the numbers spoken before,
 * after or without their titles.
 * Expected: only each step's own number, spoken after the previous title and
 * before its own, passes; list counts, heading levels and item positions are
 * never read as step numbers.
 */
describe("step numbers", { tags: ["control"] }, () => {
  test("[PL-N02] Speech with each number before its title passes the step number check", () => {
    expect(
      numbersBeforeTitles(
        [
          "list with 3 items",
          "1",
          "heading level 4, Start a process",
          "Lorem ipsum.",
          "2",
          "heading level 4, Proceed to the second step",
          "Nullam sit amet enim.",
          "three, Complete the step-by-step process, heading level 4",
        ],
        titles,
      ),
    ).toEqual([true, true, true]);
  });

  test("[PL-N02] Speech without step numbers fails the step number check", () => {
    expect(
      numbersBeforeTitles(
        [
          "list with 3 items",
          "heading level 4, Start a process",
          "1 of 3",
          "heading level 4, Proceed to the second step",
          "list 3 items",
          "heading level 4, Complete the step-by-step process",
        ],
        titles,
      ),
    ).toEqual([false, false, false]);
  });

  test("[PL-N02] Speech with each number after its title fails the step number check", () => {
    expect(
      numbersBeforeTitles(
        [
          "Start a process",
          "1",
          "Proceed to the second step",
          "2",
          "Complete the step-by-step process",
          "3",
        ],
        titles,
      ),
    ).toEqual([false, false, false]);
  });

  test("[PL-N02] Speech with numbers that do not match their steps fails the step number check", () => {
    expect(
      numbersBeforeTitles(
        [
          "3, Start a process",
          "2, Proceed to the second step",
          "1, Complete the step-by-step process",
        ],
        titles,
      ),
    ).toEqual([false, true, false]);
  });

  test("[PL-N02] Speech with titles out of order fails the step number check", () => {
    expect(
      numbersBeforeTitles(
        [
          "1, Start a process",
          "3, Complete the step-by-step process",
          "2, Proceed to the second step",
        ],
        titles,
      ),
    ).toEqual([true, true, false]);
  });
});

/**
 * Scenario: phrase logs from the before-control to past the after-control.
 * Expected: the example's speech stops before the after-control, counts each
 * title once and is empty when nothing was spoken.
 */
describe("example speech", { tags: ["control"] }, () => {
  test("[PL-N01] Speech that reaches the after-control passes the example speech check", () => {
    const reading = processListSpeech(
      [
        ["list with 3 items", "1", "heading level 4, Start a process"],
        ["2", "heading level 4, Proceed to the second step"],
        ["3", "heading level 4, Complete the step-by-step process"],
        ["out of list", "After process lists, button"],
        ["Unrelated text"],
      ],
      titles,
    );
    expect(reading).toMatchObject({ entered: true, ended: true, visits: 3 });
    expect(reading.segment).toHaveLength(3);
  });

  test("[PL-N01] Empty speech fails the example speech check", () => {
    expect(processListSpeech([[], [""]], titles)).toMatchObject({
      entered: false,
      ended: false,
      visits: 0,
    });
  });
});

/**
 * Scenario: phrase logs that stop on a VoiceOver list group, a title, empty
 * speech or the after-control.
 * Expected: only a list group reached before any title needs interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[PL-N01] A VoiceOver list group read without its steps passes the group interaction check", () => {
    expect(
      segmentAwaitsInteraction(processListSpeech([["list 3 items"]], titles)),
    ).toBe(true);
  });

  test("[PL-N01] A read title, empty speech or the after-control fails the group interaction check", () => {
    const read = (moves) =>
      segmentAwaitsInteraction(processListSpeech(moves, titles));
    expect(read([["list 3 items, 1, Start a process"]])).toBe(false);
    expect(read([[]])).toBe(false);
    expect(read([["After process lists, button"]])).toBe(false);
  });
});
