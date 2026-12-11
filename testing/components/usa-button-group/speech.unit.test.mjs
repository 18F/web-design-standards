import { describe, expect, test } from "vitest";
import {
  announcesListOf,
  expectControlSpeech,
  expectCurrentSpeech,
  speechNaming,
} from "#components/usa-button-group/speech.mjs";

const expectBackLink = (phrase) =>
  expectControlSpeech([phrase], "Back", "link");
const expectContinueButton = (phrase) =>
  expectControlSpeech([phrase], "Continue", "button");

/**
 * Negative controls for the speech parser the native group checks rely on.
 * Scenario: phrase logs for the Back link and the Continue button with and
 * without their labels and roles, alone and on a line with the other one.
 * Expected: only each label spoken with its own role passes, never a role
 * borrowed from the other control.
 */
describe("announced control name and role", { tags: ["control"] }, () => {
  test("[BG-N01] The Back link phrase passes the control speech check", () => {
    expectBackLink("Back, link");
  });

  test("[BG-N01] The Continue button phrase passes the control speech check", () => {
    expectContinueButton("button, Continue");
  });

  test("[BG-N01] A list announced on the way in passes the control speech check", () => {
    expectBackLink("list with 2 items, link, Back");
  });

  test("[BG-N01] Empty speech fails the control speech check", () => {
    expect(() => expectControlSpeech([], "Back", "link")).toThrow();
  });

  test("[BG-N01] Speech without the label fails the control speech check", () => {
    expect(() => expectBackLink("Continue, link")).toThrow();
  });

  test("[BG-N01] A button role for the Back link fails the control speech check", () => {
    expect(() => expectBackLink("Back, button")).toThrow();
  });

  test("[BG-N01] A link role for the Continue button fails the control speech check", () => {
    expect(() => expectContinueButton("Continue, link")).toThrow();
  });

  test("[BG-N01] A role taken from the next control fails the control speech check", () => {
    expect(() => expectBackLink("Back, Continue, link")).toThrow();
  });
});

/**
 * Scenario: phrase logs for entering the default group's list, as each
 * reader speaks it, and logs with the wrong count or no list.
 * Expected: only a list of exactly two items passes, and a control label
 * never supplies the list role.
 */
describe("announced list", { tags: ["control"] }, () => {
  test("[BG-N02] A list with two items passes the list speech check", () => {
    expect(announcesListOf(["list with 2 items", "link, Back"], 2)).toBe(true);
  });

  test("[BG-N02] A list of two items announced after a control passes the list speech check", () => {
    expect(announcesListOf(["Back, link, list 2 items"], 2)).toBe(true);
  });

  test("[BG-N02] A list with three items fails the list speech check", () => {
    expect(announcesListOf(["list with 3 items", "link, Back"], 2)).toBe(false);
  });

  test("[BG-N02] Speech without a list fails the list speech check", () => {
    expect(announcesListOf(["Back, link", "Continue, button"], 2)).toBe(false);
  });

  test("[BG-N02] A count without the list role fails the list speech check", () => {
    expect(announcesListOf(["2 items", "Back, link"], 2)).toBe(false);
  });
});

/**
 * Scenario: phrase logs for an unavailable Continue button, alone, after the
 * Back link and split across browse lines.
 * Expected: it passes only when its own unavailable state is spoken, never
 * one borrowed from a neighbor, and browse naming joins only a role line
 * directly before the name.
 */
describe("announced unavailable state", { tags: ["control"] }, () => {
  test("[BG-N03] A dimmed aria-disabled button passes the unavailable speech check", () => {
    expectControlSpeech(["Continue, dimmed, button"], "Continue", "button", {
      disabled: true,
    });
  });

  test("[BG-N03] An aria-disabled button without unavailable speech fails the unavailable speech check", () => {
    expect(() =>
      expectControlSpeech(["Continue, button"], "Continue", "button", {
        disabled: true,
      }),
    ).toThrow();
  });

  test("[BG-N03] Unavailable speech for an enabled button fails the unavailable speech check", () => {
    expect(() => expectContinueButton("Continue, button, dimmed")).toThrow();
  });

  test("[BG-N04] An unavailable disabled button after the Back link passes the unavailable speech check", () => {
    expectControlSpeech(
      ["link, Back, button, unavailable, Continue"],
      "Continue",
      "button",
      { disabled: true },
    );
  });

  test("[BG-N04] A neighbor's unavailable state fails the unavailable speech check", () => {
    expect(() =>
      expectControlSpeech(
        ["button, unavailable, Back, button, Continue"],
        "Continue",
        "button",
        { disabled: true },
      ),
    ).toThrow();
  });

  test("[BG-N04] A role line before the name line passes the browse naming check", () => {
    expect(
      speechNaming(
        [["link, Back"], ["button unavailable"], ["Continue"]],
        "Continue",
      ),
    ).toEqual(["button unavailable", "Continue"]);
  });

  test("[BG-N04] The role of the previous control fails the browse naming check", () => {
    expect(speechNaming([["Back, button"], ["Continue"]], "Continue")).toEqual([
      "Continue",
    ]);
  });

  test("[BG-N04] Browse speech that never speaks the label fails the browse naming check", () => {
    expect(speechNaming([["link, Back"]], "Continue")).toBeUndefined();
  });
});

/**
 * Scenario: phrase logs for the first group's Map segment with a pressed,
 * selected or current state, with none, with a negated one and with a state
 * spoken alongside another segment.
 * Expected: only Map's own pressed, selected or current state passes.
 */
describe("announced current segment", { tags: ["control"] }, () => {
  test("[BG-N05] A selected toggle button passes the current segment speech check", () => {
    expectCurrentSpeech(["Map, selected, toggle button"], "Map");
  });

  test("[BG-N05] A pressed toggle button passes the current segment speech check", () => {
    expectCurrentSpeech(["toggle button, pressed, Map"], "Map");
  });

  test("[BG-N05] A current button passes the current segment speech check", () => {
    expectCurrentSpeech(["button, current, Map"], "Map");
  });

  test("[BG-N05] A segment with no state fails the current segment speech check", () => {
    expect(() =>
      expectCurrentSpeech(["list with 3 items, Map, button"], "Map"),
    ).toThrow(/Map must be announced as the current choice/);
  });

  test("[BG-N05] A segment that is not pressed fails the current segment speech check", () => {
    expect(() =>
      expectCurrentSpeech(["toggle button, not pressed, Map"], "Map"),
    ).toThrow();
  });

  test("[BG-N05] A state spoken with another segment fails the current segment speech check", () => {
    expect(() =>
      expectCurrentSpeech(["Map, button, Hybrid, selected, button"], "Map"),
    ).toThrow(/Map must be announced as the current choice/);
  });
});
