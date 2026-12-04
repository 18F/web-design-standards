import { describe, expect, test } from "vitest";
import { expectFieldSpeech } from "#components/usa-date-picker/speech.mjs";

const label = "Appointment date";
const rangeStart = "Event start date";
const rangeEnd = "Event end date";
const expectRejected = (phrases, fieldLabel, options, failure) =>
  expect(() => expectFieldSpeech(phrases, fieldLabel, options)).toThrow(
    failure,
  );

/**
 * Controls for the date field speech parser the native tests of the date
 * picker and date range picker use.
 * Scenario: date field speech in each reader's phrasing, then empty, naming
 * another field, without an edit role, without the format hint and with
 * unavailable speech.
 * Expected: the field speech check accepts only speech that names the field's
 * own label, an edit role and the format hint, with no unavailable state.
 */
describe("date field speech", { tags: ["control"] }, () => {
  test("[DP-N01] Each reader's phrasing of a date field passes the field speech check", () => {
    expectFieldSpeech([label, "edit", "mm/dd/yyyy"], label);
    expectFieldSpeech(
      [`${label}, edit text, m m slash d d slash y y y y`],
      label,
    );
    expectFieldSpeech([`${rangeEnd}, text field, mm dd yyyy`], rangeEnd, {
      otherLabels: [rangeStart],
    });
  });

  test("[DP-N01] Empty speech fails the field speech check", () => {
    expectRejected([], label, {}, /^Speech: \[\] must name the field/);
  });

  test("[DP-N01] Speech naming only the other range field fails the field speech check", () => {
    expectRejected(
      [rangeEnd, "edit", "mm/dd/yyyy"],
      rangeStart,
      { otherLabels: [rangeEnd] },
      `must name the field "${rangeStart}"`,
    );
  });

  test("[DP-N01] Speech naming both range fields fails the field speech check", () => {
    expectRejected(
      [rangeStart, rangeEnd, "edit", "mm/dd/yyyy"],
      rangeEnd,
      { otherLabels: [rangeStart] },
      `must not name the field "${rangeStart}"`,
    );
  });

  test("[DP-N01] Speech without an edit role fails the field speech check", () => {
    expectRejected([label, "mm/dd/yyyy"], label, {}, "must speak an edit role");
  });

  test("[DP-N01] Speech without the format hint fails the field speech check", () => {
    expectRejected(
      [label, "edit"],
      label,
      {},
      "must speak the mm/dd/yyyy format hint",
    );
  });

  test("[DP-N01] Unavailable speech fails the field speech check", () => {
    expectRejected(
      [label, "edit", "unavailable", "mm/dd/yyyy"],
      label,
      {},
      "must not speak an unavailable state",
    );
  });
});
