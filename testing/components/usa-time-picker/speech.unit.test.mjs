import { describe, expect, test } from "vitest";
import {
  expectTimeOptionSpeech,
  expectTimePickerSpeech,
  expectTimeValueSpeech,
  timePhrase,
} from "#components/usa-time-picker/speech.mjs";

const collapsed = { expanded: false };

/**
 * Controls for the native speech parsers. Each test names the first native
 * check that relies on the parser behavior it pins down.
 * Scenario: time picker speech with and without the label, the combo box
 * role, the collapsed state and the preset time.
 * Expected: the time picker announcement check accepts only speech that
 * names the label, the role, the expected state and the expected time.
 */
describe("announced name, role, state and time", { tags: ["control"] }, () => {
  test("[TP-N01] A collapsed time picker phrase passes the time picker announcement check", () => {
    expectTimePickerSpeech(
      ["Appointment time, collapsed combo box"],
      collapsed,
    );
    expectTimePickerSpeech(
      ["Appointment time, combo box, collapsed"],
      collapsed,
    );
  });

  test("[TP-N01] Speech without the label fails the time picker announcement check", () => {
    expect(() =>
      expectTimePickerSpeech(["collapsed combo box"], collapsed),
    ).toThrow("must name the label");
  });

  test("[TP-N01] The combo box label in place of the time picker label fails the time picker announcement check", () => {
    expect(() =>
      expectTimePickerSpeech(
        ["Select a fruit, collapsed combo box"],
        collapsed,
      ),
    ).toThrow("must name the label");
  });

  test("[TP-N02] The preset time check accepts spaced or dotted pm and rejects speech without the time", () => {
    for (const speech of [
      "Appointment time, combo box, collapsed, 1:00pm",
      "Appointment time, combo box, collapsed, 1:00 PM",
      "Appointment time, combo box, collapsed, 1 colon 00 p.m.",
    ])
      expectTimePickerSpeech([speech], { value: "1:00pm", expanded: false });
    expect(() =>
      expectTimePickerSpeech(["Appointment time, collapsed combo box"], {
        value: "1:00pm",
        expanded: false,
      }),
    ).toThrow("must speak the time");
  });
});

/**
 * Scenario: time, option and committed value speech with the right time,
 * a time that shares digits with it, the other half of the day and a missing
 * position.
 * Expected: each check accepts only the exact time with its option position.
 */
describe("time, option and value speech", { tags: ["control"] }, () => {
  test("[TP-N03] Another hour that ends in the same digit fails the time check", () => {
    expect(() => expectTimeValueSpeech(["11:00pm"], "1:00pm")).toThrow(
      "must speak the time",
    );
  });

  test("[TP-N03] The same time in the other half of the day fails the time check", () => {
    expect(() => expectTimeValueSpeech(["1:00am"], "1:00pm")).toThrow(
      "must speak the time",
    );
  });

  test("[TP-N03] The option check accepts a time with a position and rejects another time or no position", () => {
    expectTimeOptionSpeech(["1:00pm, 27 of 48"], "1:00pm", 27, 48);
    expect(() =>
      expectTimeOptionSpeech(["1:30pm, 28 of 48"], "1:00pm", 27, 48),
    ).toThrow("must speak the time");
    expect(() => expectTimeOptionSpeech(["1:00pm"], "1:00pm", 27, 48)).toThrow(
      "must speak the option role or position",
    );
  });

  test("[TP-N04] The committed time check accepts the chosen time and rejects an unavailable time", () => {
    expectTimeValueSpeech(["2:30 PM"], "2:30pm");
    expect(() => expectTimeValueSpeech(["2:30pm, dimmed"], "2:30pm")).toThrow(
      "must not speak an unavailable state",
    );
  });

  test("[TP-N04] A name that is not a listed time fails the time check", () => {
    expect(() => timePhrase("13:00")).toThrow('Not a listed time: "13:00"');
  });
});
