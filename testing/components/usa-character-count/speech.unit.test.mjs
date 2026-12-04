import { describe, expect, test } from "vitest";
import { speaksEditRole } from "#support/native/speech.mjs";
import { spokenCounts } from "#components/usa-character-count/speech.mjs";

/**
 * Controls for the native speech parsers. Each test names the native check
 * whose speech expectation relies on the parser behavior it pins down.
 * Scenario: NVDA and VoiceOver field speech with and without an edit role
 * word.
 * Expected: the edit role check finds the role only when a role word is
 * spoken.
 */
describe("field role", { tags: ["control"] }, () => {
  test("[CC-N01] Speech with an edit role word passes the edit role check", () => {
    expect(
      speaksEditRole([
        "Text input",
        "edit",
        "You can enter up to 25 characters",
      ]),
    ).toBe(true);
    expect(speaksEditRole(["Textarea, multi line edit"])).toBe(true);
    expect(speaksEditRole(["Text input, edit text"])).toBe(true);
    expect(speaksEditRole(["Textarea, text entry area"])).toBe(true);
  });

  test("[CC-N01] Speech with only the label fails the edit role check", () => {
    expect(
      speaksEditRole(["Text input", "You can enter up to 25 characters"]),
    ).toBe(false);
    expect(speaksEditRole(["Textarea"])).toBe(false);
  });
});

/**
 * Scenario: speech holding the characters-left count, the exceeded message,
 * the painted count, the limit instruction or nothing.
 * Expected: the count check reads only the screen-reader status messages and
 * keeps every one, so the native test can reject mixed speech.
 */
describe("count status", { tags: ["control"] }, () => {
  test("[CC-N02] A singular or plural characters-left count passes the count check", () => {
    expect(spokenCounts(["x", "0 characters left"])).toEqual([
      { state: "left", count: 0 },
    ]);
    expect(spokenCounts(["1 character left"])).toEqual([
      { state: "left", count: 1 },
    ]);
  });

  test("[CC-N02] The limit instruction or empty speech fails the count check", () => {
    expect(spokenCounts(["You can enter up to 25 characters"])).toEqual([]);
    expect(spokenCounts([])).toEqual([]);
  });

  test("[CC-N03] The exceeded message with its count passes the count check", () => {
    expect(
      spokenCounts(["x", "Character limit exceeded. 1 character over limit"]),
    ).toEqual([{ state: "over", count: 1 }]);
  });

  test("[CC-N03] The painted over-limit count alone fails the count check", () => {
    expect(spokenCounts(["1 character over limit"])).toEqual([]);
  });

  test("[CC-N03] Speech with mixed counts fails the count check", () => {
    expect(
      spokenCounts([
        "0 characters left",
        "Character limit exceeded. 2 characters over limit",
        "25 characters allowed",
      ]),
    ).toEqual([
      { state: "left", count: 0 },
      { state: "over", count: 2 },
      { state: "allowed", count: 25 },
    ]);
  });
});
