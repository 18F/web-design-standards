import { describe, expect, test } from "vitest";
import {
  expectClearButtonSpeech,
  expectComboSpeech,
  expectOptionSpeech,
  expectValueSpeech,
} from "#components/usa-combo-box/speech.mjs";

const collapsed = { expanded: false };
const expectCollapsedRejected = (phrases, failure) =>
  expect(() => expectComboSpeech(phrases, collapsed)).toThrow(failure);

/**
 * Controls for the native speech parsers. Each test names the first native
 * check that relies on the parser behavior it pins down.
 * Scenario: combo box speech with and without the label, the combo box role,
 * the expected expanded state, the preset value and unavailable speech.
 * Expected: the combo box announcement check accepts only speech that names the
 * label, the role and exactly the expected state.
 */
describe("announced name, role and state", { tags: ["control"] }, () => {
  test("[CX-N01] Each concise collapsed combo box phrase passes the combo box announcement check", () => {
    expectComboSpeech(["Select a fruit, collapsed combo box"], collapsed);
    expectComboSpeech(["Select a fruit, combo box, collapsed"], collapsed);
  });

  test("[CX-N01] Empty speech fails the combo box announcement check", () => {
    expectCollapsedRejected([], "Speech: [] must not be empty");
  });

  test("[CX-N01] Speech without the label fails the combo box announcement check", () => {
    expectCollapsedRejected(["collapsed combo box"], "must name the label");
  });

  test("[CX-N01] A list box role fails the combo box announcement check", () => {
    expectCollapsedRejected(
      ["Select a fruit, collapsed list box"],
      "must speak the combo box role",
    );
  });

  test("[CX-N01] An expanded state where collapsed is expected fails the combo box announcement check", () => {
    expectCollapsedRejected(
      ["Select a fruit, expanded combo box"],
      "must speak the collapsed state",
    );
  });

  test("[CX-N01] Unavailable speech for an enabled combo box fails the combo box announcement check", () => {
    expectCollapsedRejected(
      ["Select a fruit, collapsed combo box, unavailable"],
      "must not speak an unavailable state",
    );
  });

  test("[CX-N01] Speech with both expanded and collapsed states fails the combo box announcement check", () => {
    const speech = ["Select a fruit, combo box, expanded, collapsed"];
    expect(() => expectComboSpeech(speech, { expanded: true })).toThrow(
      "must not speak the collapsed state",
    );
    expect(() => expectComboSpeech(speech, { expanded: false })).toThrow(
      "must not speak the expanded state",
    );
  });

  test("[CX-N02] The preset value check accepts the value in the same capture and rejects speech without it", () => {
    expectComboSpeech(["Select a fruit, combo box, collapsed, Blackberry"], {
      value: "Blackberry",
      expanded: false,
    });
    expect(() =>
      expectComboSpeech(["Select a fruit, collapsed combo box"], {
        value: "Blackberry",
        expanded: false,
      }),
    ).toThrow("must speak the value");
  });

  test("[CX-N05] The unavailable state check accepts unavailable speech and rejects speech without it", () => {
    expectComboSpeech(["Select a fruit, unavailable combo box"], {
      disabled: true,
    });
    expect(() =>
      expectComboSpeech(["Select a fruit, collapsed combo box"], {
        disabled: true,
      }),
    ).toThrow("must speak an unavailable state");
  });
});

/**
 * Scenario: option, committed value and clear button speech with the right
 * name, another name and a missing position or role.
 * Expected: each check accepts only the right name with its option position or
 * button role.
 */
describe("option, value and clear button speech", { tags: ["control"] }, () => {
  test("[CX-N03] The option check accepts its name with a position and rejects another name or no position", () => {
    expectOptionSpeech(["Kiwifruit, 1 of 1"], "Kiwifruit", 1, 1);
    expect(() =>
      expectOptionSpeech(["Apple, 1 of 1"], "Kiwifruit", 1, 1),
    ).toThrow("must name the option");
    expect(() => expectOptionSpeech(["Kiwifruit"], "Kiwifruit", 1, 1)).toThrow(
      "must speak the option role or position",
    );
  });

  test("[CX-N04] The committed value check accepts the chosen value and rejects another value", () => {
    expectValueSpeech(["Kiwifruit"], "Kiwifruit");
    expect(() => expectValueSpeech(["Apple"], "Kiwifruit")).toThrow(
      "must speak the value",
    );
  });

  test("[CX-N08] The clear button check accepts its name with a button role and rejects the name alone", () => {
    expectClearButtonSpeech(["Clear the select contents, button"]);
    expect(() =>
      expectClearButtonSpeech(["Clear the select contents"]),
    ).toThrow("must speak a button role");
  });
});
