import { describe, expect, test } from "vitest";
import { spokenFileInput } from "#components/usa-file-input/speech.mjs";
import { multiple, single } from "#components/usa-file-input/files.mjs";

/**
 * Controls for the native speech parser. Each test names the native check
 * whose speech expectation relies on the parser behavior it pins down.
 * Scenario: NVDA and VoiceOver file input speech with and without a button
 * role word and the hint.
 * Expected: the role and hint check finds the role only when a role word is
 * spoken and the hint only when its words are.
 */
describe("role and hint", { tags: ["control"] }, () => {
  test("[FI-N01] Speech with a button role word and the hint passes the role and hint check", () => {
    expect(
      spokenFileInput(
        [
          "Drag files here or choose from folder",
          "button",
          "Select one or more files",
        ],
        multiple,
      ),
    ).toMatchObject({ button: true, hint: true });
    expect(
      spokenFileInput(
        [
          "Drag files here or choose from folder, file upload button, Select one or more files",
        ],
        multiple,
      ),
    ).toMatchObject({ button: true, hint: true });
  });

  test("[FI-N01] Speech with only the instructions fails the role and hint check", () => {
    expect(
      spokenFileInput(["Drag files here or choose from folder"], multiple),
    ).toMatchObject({ button: false, hint: false });
  });
});

/**
 * Scenario: speech holding the visible label, or only the drop instructions
 * and hint the input speaks today.
 * Expected: the label check finds the label only when its words are spoken.
 */
describe("label", { tags: ["control"] }, () => {
  test("[FI-N02] Speech with the visible label passes the label check", () => {
    expect(
      spokenFileInput(
        ["Input accepts multiple files", "button", "Select one or more files"],
        multiple,
      ).label,
    ).toBe(true);
  });

  test("[FI-N02] Speech with only the instructions and hint fails the label check", () => {
    expect(
      spokenFileInput(
        [
          "Drag files here or choose from folder",
          "button",
          "Select one or more files",
        ],
        multiple,
      ).label,
    ).toBe(false);
  });
});

/**
 * Scenario: speech for the aria-disabled input with and without an
 * unavailable word.
 * Expected: the unavailable check finds the status only when its word is
 * spoken.
 */
describe("unavailable status", { tags: ["control"] }, () => {
  test("[FI-N03] Speech with an unavailable word passes the unavailable check", () => {
    expect(
      spokenFileInput(
        ["Drag file here or choose from folder", "button", "unavailable"],
        single,
      ).unavailable,
    ).toBe(true);
    expect(
      spokenFileInput(
        ["Drag file here or choose from folder, dimmed, button"],
        single,
      ).unavailable,
    ).toBe(true);
  });

  test("[FI-N03] Speech with only the name and role fails the unavailable check", () => {
    expect(
      spokenFileInput(
        ["Drag file here or choose from folder", "button"],
        single,
      ).unavailable,
    ).toBe(false);
  });
});
