import { describe, expect, test } from "vitest";
import { segmentAwaitsInteraction } from "#support/native/speech.mjs";
import {
  announcesListOf,
  announcesListOfThree,
  listSpeech,
} from "#components/usa-list/speech.mjs";

/**
 * Negative controls for the speech parsers the native list checks rely on.
 * Scenario: phrase logs with and without a list role and an item count,
 * some read with extra text to exclude, as another suite's fixture text is.
 * Expected: only a list role spoken with the count asked for passes, never one
 * assembled from heading, item or excluded text.
 */
describe("list role and item count", { tags: ["control"] }, () => {
  test("[LS-N01] Each NVDA and VoiceOver list announcement passes the list announcement check", () => {
    expect(
      announcesListOfThree(["list with 3 items", "bullet Ordered list item"]),
    ).toBe(true);
    expect(announcesListOfThree(["list, 3 items", "Ordered list item"])).toBe(
      true,
    );
  });

  test("[LS-N01] A list announced with four items passes the list announcement check", () => {
    expect(announcesListOf(["list with 4 items", "bullet Probe item"], 4)).toBe(
      true,
    );
    expect(announcesListOf(["list, 4 items"], 4)).toBe(true);
  });

  test("[LS-N01] A list role taken from heading or item text fails the list announcement check", () => {
    expect(
      announcesListOfThree([
        "heading level 3, Unordered list",
        "Unordered list item",
        "3 items",
      ]),
    ).toBe(false);
  });

  test("[LS-N02] A list announcement joined across removed item text fails the list announcement check", () => {
    expect(announcesListOfThree(["list Unstyled list item 3 items"])).toBe(
      false,
    );
  });

  test("[LS-N02] Empty speech or a list with another count fails the list announcement check", () => {
    expect(announcesListOfThree([])).toBe(false);
    expect(announcesListOfThree(["list 2 items", "Unstyled list item"])).toBe(
      false,
    );
    expect(announcesListOf(["list with 3 items"], 4)).toBe(false);
  });

  test("[LS-N01] A list role taken from excluded text fails the list announcement check", () => {
    const exclude = ["steps list"];
    expect(announcesListOfThree(["Steps list", "3 items"])).toBe(true);
    expect(announcesListOfThree(["Steps list", "3 items"], { exclude })).toBe(
      false,
    );
    expect(
      announcesListOfThree(["Steps list", "list 3 items"], { exclude }),
    ).toBe(true);
  });

  test("[LS-N02] A list announcement joined across excluded text fails the list announcement check", () => {
    expect(
      announcesListOfThree(["list Steps page 3 items"], {
        exclude: ["steps page"],
      }),
    ).toBe(false);
  });

  test("[LS-N01] A list announced with the count asked for passes the list announcement check", () => {
    expect(announcesListOf(["list 5 items", "heading level 2, Card"], 5)).toBe(
      true,
    );
    expect(announcesListOf(["list with 12 items"], 12)).toBe(true);
  });

  test("[LS-N01] A count that differs or only ends in the one asked for fails the list announcement check", () => {
    expect(announcesListOf(["list with 5 items"], 3)).toBe(false);
    expect(announcesListOf(["list 15 items"], 5)).toBe(false);
  });
});

/**
 * Scenario: a phrase log of the whole default page, read one example at a
 * time.
 * Expected: each example's speech runs from its heading to the next heading
 * and never borrows another example's list announcement.
 */
describe("example attribution", { tags: ["control"] }, () => {
  const page = [
    ["heading level 3, Unordered list"],
    ["list with 3 items", "bullet Unordered list item"],
    ["bullet Unordered list item"],
    ["bullet Unordered list item"],
    ["out of list", "heading level 3, Ordered list"],
    ["list with 3 items", "1. Ordered list item"],
    ["2. Ordered list item"],
    ["3. Ordered list item"],
    ["out of list", "heading level 3, Unstyled list"],
    ["Unstyled list item"],
    ["Unstyled list item"],
    ["Unstyled list item"],
    ["out of list", "After lists, button"],
  ];

  test("[LS-N02] An unstyled example after an announced list fails the list announcement check", () => {
    const reading = listSpeech(page, "unstyled list", "unstyled list item");
    expect(reading).toMatchObject({ entered: true, ended: true, visits: 3 });
    expect(announcesListOfThree(reading.phrases)).toBe(false);
  });

  test("[LS-N01] An ordered example read after the unordered one passes the list announcement check", () => {
    const reading = listSpeech(page, "ordered list", "ordered list item");
    expect(reading).toMatchObject({ entered: true, ended: true, visits: 3 });
    expect(reading.phrases[1]).toBe("1. Ordered list item");
    expect(announcesListOfThree(reading.phrases)).toBe(true);
  });

  test("[LS-N01] The example speech check accepts the unordered steps and rejects the next heading", () => {
    const reading = listSpeech(page, "unordered list", "unordered list item");
    expect(reading).toMatchObject({ entered: true, ended: true, visits: 3 });
    expect(reading.segment).toHaveLength(3);
  });

  test("[LS-N01] Speech from before the heading fails the example speech check", () => {
    expect(
      listSpeech(
        [["Before lists, button"]],
        "unordered list",
        "unordered list item",
      ),
    ).toMatchObject({ entered: false, visits: 0, phrases: [] });
  });
});

/**
 * Scenario: phrase logs that stop after the heading on a VoiceOver list group,
 * an item, empty speech or the next heading.
 * Expected: only a list group reached before any item needs interaction.
 */
describe("group interaction", { tags: ["control"] }, () => {
  test("[LS-N01] A VoiceOver list group read without its items passes the group interaction check", () => {
    expect(
      segmentAwaitsInteraction(
        listSpeech(
          [["heading level 3, Unordered list"], ["list 3 items"]],
          "unordered list",
          "unordered list item",
        ),
      ),
    ).toBe(true);
  });

  test("[LS-N01] A read item, empty speech or the next heading fails the group interaction check", () => {
    const heading = ["heading level 3, Unordered list"];
    const read = (steps) =>
      segmentAwaitsInteraction(
        listSpeech(
          [heading, ...steps],
          "unordered list",
          "unordered list item",
        ),
      );
    expect(read([["list 3 items, Unordered list item"]])).toBe(false);
    expect(read([[]])).toBe(false);
    expect(read([["heading level 3, Ordered list"]])).toBe(false);
  });
});
