import { describe, expect, test } from "vitest";
import { speaksName } from "#support/native/speech.mjs";
import { spokenCurrentState } from "#components/usa-in-page-navigation/speech.mjs";

/**
 * Negative controls for the speech parser the native current state check
 * relies on. Each test carries the ID of the native check whose assertion
 * depends on it.
 * Scenario: phrase logs where the state is spoken with another link, with a
 * longer link name, with the title, on its own or not at all.
 * Expected: only a state spoken with the named link, or alone after it,
 * reaches the check.
 */
describe("current state attribution", { tags: ["control"] }, () => {
  test("[IP-N04] Current state spoken with a different link fails the current state check", () => {
    expect(
      spokenCurrentState(
        ["Lorem ipsum dolor, link", "Nullam sit amet enim, current location"],
        "Lorem ipsum dolor",
      ),
    ).toEqual([]);
  });

  test("[IP-N04] A longer link name containing the target name fails the current state check", () => {
    expect(
      spokenCurrentState(
        ["Aliquam erat volutpat: velit vitae ligula volutpat, link, current"],
        "Vitae ligula",
      ),
    ).toEqual([]);
  });

  test("[IP-N04] Current state spoken with the title fails the current state check", () => {
    expect(
      spokenCurrentState(
        ["On this page, current", "Lorem ipsum dolor, link"],
        "Lorem ipsum dolor",
      ),
    ).toEqual([]);
  });

  test("[IP-N04] A link named without a state fails the current state check", () => {
    expect(spokenCurrentState([], "Lorem ipsum dolor")).toEqual([]);
    expect(
      spokenCurrentState(["Lorem ipsum dolor, link"], "Lorem ipsum dolor"),
    ).toEqual([]);
  });

  test("[IP-N04] A current location or current page phrase passes the current state check", () => {
    expect(
      spokenCurrentState(
        ["Lorem ipsum dolor, link, current location"],
        "Lorem ipsum dolor",
      ),
    ).toEqual(["current"]);
    expect(spokenCurrentState(["current page"], "Lorem ipsum dolor")).toEqual([
      "current",
    ]);
  });
});

/**
 * Scenario: phrase logs that speak a link name whole, inside a longer link
 * name, with its colon dropped, and only in part.
 * Expected: the spoken name check passes only for the whole name in whole
 * words.
 */
describe("spoken names", { tags: ["control"] }, () => {
  test("[IP-N02] The spoken name check accepts whole words and rejects a partial name", () => {
    expect(speaksName(["Lorem ipsum, link"], "Lorem ipsum dolor")).toBe(false);
    expect(speaksName(["Lorem ipsum dolor, link"], "Lorem ipsum dolor")).toBe(
      true,
    );
  });

  test("[IP-N02] A name spoken with its colon dropped passes the spoken name check", () => {
    expect(
      speaksName(
        ["Aliquam erat volutpat velit vitae ligula volutpat link"],
        "Aliquam erat volutpat: velit vitae ligula volutpat",
      ),
    ).toBe(true);
  });
});
