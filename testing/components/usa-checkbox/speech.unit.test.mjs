import { describe, expect, test } from "vitest";
import {
  firstCheckboxSpeech,
  spokenState,
} from "#components/usa-checkbox/speech.mjs";

/**
 * Controls for the native speech parsers. Each test names the native check
 * whose speech assertion relies on the parser behavior it pins down.
 * Scenario: phrase logs where a state word follows another checkbox's name,
 * stands alone, sits inside the label or contradicts another state.
 * Expected: the spoken state check keeps only states spoken for the named
 * checkbox, and keeps every contradictory state so the caller rejects them.
 */
describe("checked state attribution", { tags: ["control"] }, () => {
  test("[CB-N03] A checked state spoken for a different named checkbox fails the spoken state check", () => {
    expect(
      spokenState(
        ["Frederick Douglass, check box", "Sojourner Truth, checked"],
        "Frederick Douglass",
      ),
    ).toEqual([]);
  });

  test("[CB-N03] A state-only announcement for the focused checkbox passes the spoken state check", () => {
    expect(spokenState(["checked"], "Frederick Douglass")).toEqual(["checked"]);
  });

  test("[CB-N01] Empty speech or a state word inside the label fails the spoken state check", () => {
    expect(spokenState([], "Checked option")).toEqual([]);
    expect(
      spokenState(["Checked option, check box"], "Checked option"),
    ).toEqual([]);
  });

  test("[CB-N01] A pair of contradictory announcements fails the spoken state check", () => {
    expect(
      spokenState(["half checked", "checked"], "Frederick Douglass"),
    ).toEqual(["mixed", "checked"]);
    expect(
      spokenState(["not checked", "checked"], "Frederick Douglass"),
    ).toEqual(["unchecked", "checked"]);
  });
});

/**
 * Scenario: the mixed phrases half checked, partially checked and mixed after
 * the name and role.
 * Expected: the spoken state check reports mixed and never also checked.
 */
describe("mixed state phrases", { tags: ["control"] }, () => {
  test("[CB-N05] The half checked phrase passes the spoken state check", () => {
    expect(
      spokenState(
        ["Frederick Douglass, check box, half checked"],
        "Frederick Douglass",
      ),
    ).toEqual(["mixed"]);
  });

  test("[CB-N05] The partially checked phrase passes the spoken state check", () => {
    expect(
      spokenState(
        ["Frederick Douglass, check box, partially checked"],
        "Frederick Douglass",
      ),
    ).toEqual(["mixed"]);
  });

  test("[CB-N05] The mixed phrase passes the spoken state check", () => {
    expect(
      spokenState(
        ["Frederick Douglass, check box, mixed"],
        "Frederick Douglass",
      ),
    ).toEqual(["mixed"]);
  });
});

/**
 * Scenario: the unchecked phrases not checked, not selected, unchecked and
 * unselected.
 * Expected: the spoken state check reports unchecked and never also
 * checked.
 */
describe("unchecked state phrases", { tags: ["control"] }, () => {
  test("[CB-N04] The not checked phrase passes the spoken state check", () => {
    expect(spokenState(["not checked"], "Frederick Douglass")).toEqual([
      "unchecked",
    ]);
  });

  test("[CB-N04] The not selected phrase passes the spoken state check", () => {
    expect(spokenState(["not selected"], "Frederick Douglass")).toEqual([
      "unchecked",
    ]);
  });

  test("[CB-N04] The unchecked phrase passes the spoken state check", () => {
    expect(spokenState(["unchecked"], "Frederick Douglass")).toEqual([
      "unchecked",
    ]);
  });

  test("[CB-N04] The unselected phrase passes the spoken state check", () => {
    expect(spokenState(["unselected"], "Frederick Douglass")).toEqual([
      "unchecked",
    ]);
  });
});

/**
 * Scenario: reader cursor logs that pair a checkbox role and state with a
 * label in one or several actions, or cross other speech before the label.
 * Expected: the browse speech check joins a role and state only to the label
 * right after it, rejects speech that crosses another checkbox, label or text,
 * and leaves incomplete speech unresolved.
 */
describe("browse utterances", { tags: ["control"] }, () => {
  test("[CB-N08] A role and state followed by its label passes the browse speech check", () => {
    expect(
      firstCheckboxSpeech([
        ["grouping, Select any historical figure"],
        ["check box, checked"],
        ["Sojourner Truth"],
      ]),
    ).toEqual(["check box, checked", "Sojourner Truth"]);
  });

  test("[CB-N08] An unavailable state with the entire tile label passes the browse speech check", () => {
    const label =
      "Sojourner Truth This is optional text that can be used to describe the label in more detail.";
    expect(
      firstCheckboxSpeech([
        ["section, grouping, Select any historical figure"],
        ["check box, unavailable, checked"],
        [label],
      ]),
    ).toEqual(["check box, unavailable, checked", label]);
  });

  test("[CB-N08] A single cursor action with name, role and state passes the browse speech check", () => {
    expect(
      firstCheckboxSpeech([
        ["Select any historical figure, group"],
        ["Sojourner Truth, checked, checkbox"],
      ]),
    ).toEqual(["Sojourner Truth, checked, checkbox"]);
  });

  test("[CB-N08] A name spoken after another checkbox fails the browse speech check", () => {
    expect(() =>
      firstCheckboxSpeech([
        ["check box, unavailable, checked"],
        ["check box, not checked, Sojourner Truth"],
        ["Sojourner Truth"],
      ]),
    ).toThrow("Checkbox role/state was not followed by its label");
  });

  test("[CB-N08] A name spoken after a different label fails the browse speech check", () => {
    expect(() =>
      firstCheckboxSpeech([
        ["check box, unavailable, checked"],
        ["Frederick Douglass"],
        ["Sojourner Truth"],
      ]),
    ).toThrow("Checkbox role/state was not followed by its label");
  });

  test("[CB-N08] A name spoken after unrelated text fails the browse speech check", () => {
    expect(() =>
      firstCheckboxSpeech([
        ["check box, unavailable, checked"],
        ["An unrelated paragraph"],
        ["Sojourner Truth"],
      ]),
    ).toThrow("Checkbox role/state was not followed by its label");
  });

  test("[CB-N08] A name spoken after an empty capture fails the browse speech check", () => {
    expect(() =>
      firstCheckboxSpeech([
        ["check box, unavailable, checked"],
        [],
        ["Sojourner Truth"],
      ]),
    ).toThrow("Checkbox role/state was not followed by its label");
  });

  test("[CB-N08] Another named checkbox's checked state fails the browse speech check", () => {
    expect(() =>
      firstCheckboxSpeech([
        ["Frederick Douglass, check box, checked"],
        ["Sojourner Truth"],
      ]),
    ).toThrow("Reader crossed the expected checkbox");
  });

  test("[CB-N08] Another checkbox whose label has punctuation fails the browse speech check", () => {
    expect(() =>
      firstCheckboxSpeech([
        ["Booker T. Washington, check box, not checked"],
        ["Sojourner Truth"],
      ]),
    ).toThrow("Reader crossed the expected checkbox");
    expect(
      spokenState(
        ["Booker T. Washington, check box", "Sojourner Truth, checked"],
        "Sojourner Truth",
      ),
    ).toEqual([]);
  });

  test("[CB-N07] A label without its role or incomplete speech fails the browse speech check", () => {
    expect(() => firstCheckboxSpeech([["Sojourner Truth"]])).toThrow(
      "Reader crossed the expected checkbox",
    );
    expect(firstCheckboxSpeech([])).toBeUndefined();
    expect(firstCheckboxSpeech([["check box, checked"]])).toBeUndefined();
  });
});
