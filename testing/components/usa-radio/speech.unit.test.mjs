import { describe, expect, test } from "vitest";
import {
  expectRadioSpeech,
  expectRadioEntrySpeech,
  firstRadioSpeech,
  spokenRadioState,
} from "#components/usa-radio/speech.mjs";

const truth = "Sojourner Truth";
const expectTruthSelected = (phrase) =>
  expectRadioSpeech([phrase], truth, "selected");
const stateOfTruth = (phrases) => spokenRadioState(phrases, truth);
const expectEntryRejected = (phrase) =>
  expect(() => expectRadioEntrySpeech([phrase], truth)).toThrow();

/**
 * Controls for the native speech parsers. Each test names the native check
 * whose speech check relies on the parser behavior it pins down.
 * Scenario: phrase logs that name a radio, its role and its state, or that
 * change the name, drop or alter the role or contradict the state.
 * Expected: the radio speech check accepts only the named radio with a radio
 * role and one consistent state.
 */
describe("announced name, role and state", { tags: ["control"] }, () => {
  test("[RB-N01] The selected radio button phrase passes the radio speech check", () => {
    expectTruthSelected("Sojourner Truth, radio button, selected");
  });

  test("[RB-N01] The selected radio phrase passes the radio speech check", () => {
    expectTruthSelected("Sojourner Truth, selected, radio");
  });

  test("[RB-N01] The not selected radio button phrase passes the radio speech check", () => {
    expectRadioSpeech(
      ["Sojourner Truth, not selected, radio button"],
      truth,
      "unselected",
    );
  });

  test("[RB-N01] A checked radio phrase for another named radio passes the radio speech check", () => {
    expectRadioSpeech(
      ["Booker T. Washington, radio, checked"],
      "Booker T. Washington",
      "selected",
    );
  });

  test("[RB-N01] Empty speech fails the radio speech check", () => {
    expect(() => expectRadioSpeech([], truth, "selected")).toThrow();
  });

  test("[RB-N01] A different radio name fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected("Frederick Douglass, radio, selected"),
    ).toThrow();
  });

  test("[RB-N01] Speech without a radio role fails the radio speech check", () => {
    expect(() => expectTruthSelected("Sojourner Truth, selected")).toThrow();
  });

  test("[RB-N01] A radio group role fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected("Sojourner Truth, radio group, selected"),
    ).toThrow();
  });

  test("[RB-N01] A radio button group role fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected("Sojourner Truth, radio button group, selected"),
    ).toThrow();
  });

  test("[RB-N01] Speech both selected and unselected fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected("Sojourner Truth, radio, unselected, selected"),
    ).toThrow();
  });

  test("[RB-N01] Speech both mixed and selected fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected("Sojourner Truth, radio, mixed, selected"),
    ).toThrow();
  });

  test("[RB-N01] Speech both partially checked and selected fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected(
        "Sojourner Truth, radio, partially checked, selected",
      ),
    ).toThrow();
  });

  test("[RB-N01] Speech that crosses into another radio name fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected(
        "Sojourner Truth, radio, selected; Frederick Douglass",
      ),
    ).toThrow();
  });

  test("[RB-N01] Unavailable speech for an enabled radio fails the radio speech check", () => {
    expect(() =>
      expectTruthSelected("Sojourner Truth, radio, selected, unavailable"),
    ).toThrow();
  });

  test("[RB-N01] A partially checked and selected phrase fails the spoken state check", () => {
    expect(
      stateOfTruth(["Sojourner Truth, radio, partially checked, selected"]),
    ).toEqual(["mixed", "selected"]);
  });
});

/**
 * Scenario: a disabled radio announced with and without an unavailable word.
 * Expected: the radio speech check requires unavailable speech when the radio
 * is disabled.
 */
describe("disabled radio", { tags: ["control"] }, () => {
  test("[RB-N05] A disabled radio without unavailable speech fails the radio speech check", () => {
    expect(() =>
      expectRadioSpeech(
        ["Sojourner Truth, radio, selected"],
        truth,
        "selected",
        { disabled: true },
      ),
    ).toThrow();
    expectRadioSpeech(
      ["Sojourner Truth, radio, selected, dimmed"],
      truth,
      "selected",
      { disabled: true },
    );
  });
});

describe("entry and state-only updates", () => {
  /**
   * State-only speech is meaningful only when the native test independently
   * established the focused radio's identity before the action.
   * Scenario: state-only updates, empty speech, a name alone and contradictory
   * or misattributed states.
   * Expected: the spoken state check reports selected only for a lone checked
   * update on the focused radio.
   */
  test(
    "[RB-N03] The spoken state check accepts state-only updates and rejects empty or contradictory speech",
    { tags: ["control"] },
    () => {
      expect(stateOfTruth(["checked"])).toEqual(["selected"]);
      expect(
        stateOfTruth([
          "Choose one historical figure before continuing.. checked",
        ]),
      ).toEqual(["selected"]);
      expect(stateOfTruth([])).not.toEqual(["selected"]);
      expect(stateOfTruth(["Sojourner Truth"])).not.toEqual(["selected"]);
      expect(stateOfTruth(["not checked"])).not.toEqual(["selected"]);
      expect(stateOfTruth(["mixed, checked"])).not.toEqual(["selected"]);
      expect(stateOfTruth(["not selected, selected"])).not.toEqual([
        "selected",
      ]);
      expect(stateOfTruth(["Frederick Douglass checked"])).not.toEqual([
        "selected",
      ]);
    },
  );

  /**
   * Entry identification is separate from change speech.
   * Scenario: named radio entry with or without an explicit unchecked word.
   * Expected: the entry speech check requires the correct name, role and
   * descriptions and rejects empty, wrong-target, group-only and
   * contradictory-state speech, and entry alone never implies unselected.
   */
  test(
    "[RB-N03] The entry speech check accepts a named radio entry and rejects empty or wrong-target speech",
    { tags: ["control"] },
    () => {
      expectRadioEntrySpeech(["Sojourner Truth radio button, 1 of 4"], truth);
      expectRadioEntrySpeech(
        ["Sojourner Truth radio button not checked"],
        truth,
      );
      expect(stateOfTruth(["Sojourner Truth radio button"])).toEqual([]);
      expect(() =>
        expectRadioSpeech(
          ["Sojourner Truth radio button"],
          truth,
          "unselected",
        ),
      ).toThrow();
      expect(() => expectRadioEntrySpeech([], truth)).toThrow();
      expectEntryRejected("Sojourner Truth");
      expectEntryRejected("Radio button");
      expectEntryRejected("Sojourner Truth radio button group");
      expectEntryRejected("Frederick Douglass radio button");
      expectEntryRejected("Sojourner Truth radio button; Frederick Douglass");
      expectEntryRejected("Sojourner Truth selected radio button");
      expectEntryRejected("Sojourner Truth mixed radio button");
      expectEntryRejected("Sojourner Truth radio button unchecked checked");
      expectEntryRejected("Sojourner Truth unavailable radio button");
      expect(() =>
        expectRadioEntrySpeech(["Sojourner Truth radio button"], truth, {
          description: "Select one historical figure before continuing.",
        }),
      ).toThrow();
    },
  );
});

/**
 * Scenario: reader cursor logs that pair a radio role and state with a label in
 * one or several actions, or cross other speech before the label.
 * Expected: the browse speech check joins a role and state only to the label
 * right after it and rejects speech that crosses other content or another
 * radio.
 */
describe("browse utterances", { tags: ["control"] }, () => {
  test("[RB-N05] The browse speech check accepts adjacent role and label utterances and rejects crossed ones", () => {
    expect(
      firstRadioSpeech([["Radio button, selected"], [], ["Sojourner Truth"]]),
    ).toEqual(["Radio button, selected", "Sojourner Truth"]);
    expect(firstRadioSpeech([["Sojourner Truth, radio, selected"]])).toEqual([
      "Sojourner Truth, radio, selected",
    ]);
    expect(() =>
      firstRadioSpeech([
        ["Radio button, selected"],
        ["Other content"],
        ["Sojourner Truth"],
      ]),
    ).toThrow(/not followed by its label/);
    expect(() =>
      firstRadioSpeech([
        ["Radio button, selected"],
        ["Frederick Douglass"],
        ["Sojourner Truth"],
      ]),
    ).toThrow(/not followed by its label/);
    expect(() =>
      firstRadioSpeech([["Sojourner Truth"], ["Radio button, selected"]]),
    ).toThrow(/crossed the first radio/);
  });
});
