import { describe, expect, test } from "vitest";
import {
  day,
  groupHint,
  legend,
  month,
  year,
} from "#components/usa-memorable-date/date.mjs";
import {
  expectFieldSpeech,
  expectLegendBeforeMonth,
  monthFieldSpeech,
} from "#components/usa-memorable-date/speech.mjs";

const expectRejected = (phrases, field, options, failure) =>
  expect(() => expectFieldSpeech(phrases, field, options)).toThrow(failure);

/**
 * Controls for the field speech parser the native tests use.
 * Scenario: month, day and year speech in each reader's phrasing, then empty,
 * without the role, with the wrong role, without the hint, with the visible
 * group hint and with an unavailable state.
 * Expected: the field speech check accepts only speech that names the label,
 * the field's role and its own hint, never the group hint, and speaks
 * unavailable only for an unavailable field.
 */
describe("field speech", { tags: ["control"] }, () => {
  test("[MM-N01] Each reader's phrasing of the fields passes the field speech check", () => {
    expectFieldSpeech(
      [
        "Date of Birth  grouping",
        "Month  combo box  - Select -  collapsed",
        month.hint,
      ],
      month,
    );
    expectFieldSpeech(
      [`Month, - Select -, pop-up button, ${month.hint}, Date of Birth, group`],
      month,
    );
    expectFieldSpeech(["Day  edit", day.hint], day);
    expectFieldSpeech([`Year, edit text, ${year.hint}`], year);
  });

  test("[MM-N01] Empty speech fails the field speech check", () => {
    expectRejected([], day, {}, /^Speech: \[\] must name the field/);
  });

  test("[MM-N01] Speech without the select role fails the field speech check", () => {
    expectRejected(
      ["Month", "edit", month.hint],
      month,
      {},
      "must speak a select role",
    );
  });

  test("[MM-N01] Speech without an edit role fails the field speech check", () => {
    expectRejected(
      ["Day", "combo box", day.hint],
      day,
      {},
      "must speak an edit role",
    );
  });

  test("[MM-N01] Speech without the field hint fails the field speech check", () => {
    expectRejected(["Year", "edit"], year, {}, "must speak the field hint");
  });

  test("[MM-N01] Speech of the visible group hint fails the field speech check", () => {
    expectRejected(
      ["Day", "edit", day.hint, groupHint],
      day,
      {},
      "must not speak the visible group hint",
    );
  });

  test("[MM-N03] The field speech check accepts unavailable speech for an unavailable field and rejects it otherwise", () => {
    const speech = ["Day", "edit", "unavailable", day.hint];
    expectFieldSpeech(speech, day, { disabled: true });
    expectRejected(speech, day, {}, "must not speak an unavailable state");
    expectRejected(
      ["Day", "edit", day.hint],
      day,
      { disabled: true },
      "must speak an unavailable state",
    );
  });
});

/**
 * Controls for the legend order parser the native tests use.
 * Scenario: browse speech with the legend as a group before Month, then
 * without the legend, without a group, with the legend after Month and with
 * the visible group hint.
 * Expected: the legend order check accepts only the first.
 */
describe("legend speech", { tags: ["control"] }, () => {
  const monthSpeech = ["Month", month.hint, "Month  combo box  - Select -"];

  test("[MM-N02] The legend read as a group before Month passes the legend order check", () => {
    expectLegendBeforeMonth([`${legend}  grouping`, ...monthSpeech]);
    expectLegendBeforeMonth([`${legend}, group`, ...monthSpeech]);
  });

  test("[MM-N02] Speech without the legend fails the legend order check", () => {
    expect(() => expectLegendBeforeMonth(["grouping", ...monthSpeech])).toThrow(
      "must speak the legend",
    );
  });

  test("[MM-N02] A legend not read as a group fails the legend order check", () => {
    expect(() => expectLegendBeforeMonth([legend, ...monthSpeech])).toThrow(
      "must speak a group",
    );
  });

  test("[MM-N02] A legend read after Month fails the legend order check", () => {
    expect(() =>
      expectLegendBeforeMonth([...monthSpeech, `${legend}  grouping`]),
    ).toThrow('must speak the legend before "Month"');
  });

  test("[MM-N02] Speech of the visible group hint fails the legend order check", () => {
    expect(() =>
      expectLegendBeforeMonth([
        `${legend}  grouping`,
        groupHint,
        ...monthSpeech,
      ]),
    ).toThrow("must not speak the visible group hint");
  });
});

/**
 * Scenario: cursor steps as VoiceOver speaks the month field, as one item,
 * and as NVDA's browse mode reads it, as the label, the hint and the select
 * on separate lines, and steps that stop short of the select role, speak it
 * before the label or read another field in between.
 * Expected: only steps that speak the Month label and then a select role,
 * with no other field between them, pass the month field check.
 */
describe("month field steps", { tags: ["control"] }, () => {
  const voiceOver = [
    ["grouping, Date of Birth"],
    ["Month, - Select -, pop up button, Select a month from the dropdown."],
  ];
  const nvda = [
    ["grouping, Date of Birth"],
    ["Month"],
    ["Select a month from the dropdown."],
    ["combo box, collapsed, - Select -"],
  ];

  test("[MM-N02] Each reader's phrasing of the month field passes the month field check", () => {
    expect(monthFieldSpeech(voiceOver)).toEqual(voiceOver[1]);
    expect(monthFieldSpeech(nvda)).toEqual(nvda.slice(1).flat());
  });

  test("[MM-N02] Speech that ends before the select role fails the month field check", () => {
    expect(monthFieldSpeech(nvda.slice(0, 3))).toBeUndefined();
  });

  test("[MM-N02] A select role spoken before the Month label fails the month field check", () => {
    expect(
      monthFieldSpeech([["combo box, collapsed, - Select -"], ["Month"]]),
    ).toBeUndefined();
  });

  test("[MM-N02] A day field read between the Month label and a select role fails the month field check", () => {
    expect(
      monthFieldSpeech([
        ["Month"],
        ["Day"],
        ["combo box, collapsed, - Select -"],
      ]),
    ).toBeUndefined();
  });
});
