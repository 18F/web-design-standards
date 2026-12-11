import { describe, expect, test } from "vitest";
import {
  speaksLabel,
  spokenSummaries,
} from "#components/usa-validation/speech.mjs";
import { code, comment } from "#components/usa-validation/validation.mjs";

const uppercase = "Use at least one uppercase character";
const number = "Use at least one number";

/**
 * Controls for the native speech parsers. Each test names the native check
 * whose speech expectation relies on the parser behavior it pins down. The
 * edit role parser is the character count suite's, whose controls sit beside
 * it.
 * Scenario: field speech with and without the label as words of its own.
 * Expected: the label check finds the label only outside the legend and the
 * heading.
 */
describe("field label", { tags: ["control"] }, () => {
  test("[VL-N01] Speech with the label outside the legend and heading passes the label check", () => {
    expect(
      speaksLabel(["Enter a code", "grouping", "Code", "edit", "blank"], code),
    ).toBe(true);
    expect(
      speaksLabel(["Comment, edit text, Enter a comment, group"], comment),
    ).toBe(true);
  });

  test("[VL-N01] Speech naming only the legend or the heading fails the label check", () => {
    expect(speaksLabel(["Enter a code", "grouping", "edit"], code)).toBe(false);
    expect(speaksLabel(["Code requirements", "edit text"], code)).toBe(false);
    expect(speaksLabel(["Enter a comment, group, edit text"], comment)).toBe(
      false,
    );
  });
});

/**
 * Scenario: speech holding the whole summary once or twice, an outdated
 * summary before the current one, a summary cut short, or only the visible
 * requirement text.
 * Expected: the summary check returns every whole summary spoken, repeated
 * or outdated, and nothing for partial or list-only speech.
 */
describe("status summary", { tags: ["control"] }, () => {
  test("[VL-N02] A whole summary after the typed character passes the summary check", () => {
    expect(
      spokenSummaries(
        ["1", `${uppercase} status incomplete. ${number} status complete.`],
        code,
      ),
    ).toEqual([
      [
        { text: uppercase, status: "incomplete" },
        { text: number, status: "complete" },
      ],
    ]);
    expect(
      spokenSummaries(["x", "Cannot be empty status complete."], comment),
    ).toEqual([[{ text: "Cannot be empty", status: "complete" }]]);
  });

  test("[VL-N02] A summary spoken twice in a row fails the summary check", () => {
    const summary = `${uppercase} status incomplete. ${number} status complete.`;
    expect(spokenSummaries(["1", summary, summary], code)).toHaveLength(2);
  });

  test("[VL-N02] NVDA's hosted speech after 1 in the code field, the summary twice, fails the summary check", () => {
    expect(
      spokenSummaries(
        [
          "1. Use at least one uppercase character status incomplete. Use at least one number status complete.. Use at least one uppercase character status incomplete. Use at least one number status complete.",
        ],
        code,
      ),
    ).toHaveLength(2);
  });

  test("[VL-N02] NVDA's hosted speech after x in the comment field, the summary twice, fails the summary check", () => {
    expect(
      spokenSummaries(
        [
          "x. Cannot be empty status complete.. Cannot be empty status complete.",
        ],
        comment,
      ),
    ).toHaveLength(2);
  });

  test("[VL-N02] An outdated summary before the current one fails the summary check", () => {
    expect(
      spokenSummaries(
        [
          `${uppercase} status incomplete. ${number} status incomplete.`,
          `${uppercase} status incomplete. ${number} status complete.`,
        ],
        code,
      ),
    ).toEqual([
      [
        { text: uppercase, status: "incomplete" },
        { text: number, status: "incomplete" },
      ],
      [
        { text: uppercase, status: "incomplete" },
        { text: number, status: "complete" },
      ],
    ]);
  });

  test("[VL-N02] A summary cut short or the list text alone fails the summary check", () => {
    expect(spokenSummaries([`${number} status complete.`], code)).toEqual([]);
    expect(spokenSummaries([uppercase, number], code)).toEqual([]);
    expect(spokenSummaries(["Cannot be empty"], comment)).toEqual([]);
    expect(spokenSummaries([], comment)).toEqual([]);
  });
});
