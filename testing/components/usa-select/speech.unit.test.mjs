import { describe, expect, test } from "vitest";
import {
  expectSelectSpeech,
  hasListRole,
  hasSelectRole,
} from "#components/usa-select/speech.mjs";
import {
  label,
  multipleOptions,
  singleOptions,
} from "#components/usa-select/select.mjs";

const [placeholder] = singleOptions;
const longOption = multipleOptions[3];

const expectRejected = (phrases, options, failure) =>
  expect(() => expectSelectSpeech(phrases, options)).toThrow(failure);

/**
 * Controls for the select role parsers the native tests use.
 * Scenario: NVDA and VoiceOver select and list speech, with and without a
 * role word, and speech whose only role words sit inside the label or an
 * option text.
 * Expected: each role check finds its role only when it is spoken apart from
 * the label and the option texts, and the list check rejects select speech.
 */
describe("select and list roles", { tags: ["control"] }, () => {
  test("[SL-N01] Speech with a select role word passes the select role check", () => {
    expect(hasSelectRole([label, "combo box", placeholder])).toBe(true);
    expect(hasSelectRole([`${label}, ${placeholder}, pop up button`])).toBe(
      true,
    );
    expect(hasSelectRole([`${label}, ${placeholder}, popup button`])).toBe(
      true,
    );
  });

  test("[SL-N01] Speech with only the label and option texts fails the select role check", () => {
    expect(hasSelectRole([label, placeholder, longOption])).toBe(false);
    expect(hasSelectRole([])).toBe(false);
  });

  test("[SL-N03] Speech with a list role word passes the list role check", () => {
    expect(hasListRole([label, "list"])).toBe(true);
    expect(hasListRole([`${label}, list box`])).toBe(true);
  });

  test("[SL-N03] Select speech or speech with only option texts fails the list role check", () => {
    expect(hasListRole([label, "combo box"])).toBe(false);
    expect(hasListRole([label, "list", "pop up button"])).toBe(false);
    expect(hasListRole([label, longOption])).toBe(false);
  });
});

/**
 * Controls for the select speech check the native tests use.
 * Scenario: select speech in each reader's phrasing, then empty, without the
 * value, with an edit role, with an expanded state, and with and without an
 * unavailable state.
 * Expected: the check accepts only speech that names the label and the
 * role, speaks a given value, speaks no edit role or expanded state, and
 * speaks unavailable only for an unavailable select.
 */
describe("select speech", { tags: ["control"] }, () => {
  test("[SL-N01] Each reader's phrasing of the select passes the select speech check", () => {
    expectSelectSpeech([label, "combo box", placeholder, "collapsed"], {
      value: placeholder,
    });
    expectSelectSpeech([`${placeholder}, ${label}, pop up button`], {
      value: placeholder,
    });
    expectSelectSpeech([`${label}, list box`], { multiple: true });
  });

  test("[SL-N01] Empty speech fails the select speech check", () => {
    expectRejected([], {}, /^Speech: \[\] must name the label/);
  });

  test("[SL-N01] Speech without the value fails the select speech check", () => {
    expectRejected(
      [label, "combo box"],
      { value: placeholder },
      "must speak the value",
    );
  });

  test("[SL-N01] Speech with an edit role fails the select speech check", () => {
    expectRejected(
      [label, "combo box", "edit", placeholder],
      { value: placeholder },
      "must not speak an edit role",
    );
  });

  test("[SL-N01] Speech with an expanded state fails the select speech check", () => {
    expectRejected(
      [label, "combo box", "expanded", placeholder],
      { value: placeholder },
      "must not speak an expanded state",
    );
  });

  test("[SL-N01] Speech of an available select with an unavailable state fails the select speech check", () => {
    expectRejected(
      [label, "combo box", "unavailable", placeholder],
      { value: placeholder },
      "must not speak an unavailable state",
    );
  });

  test("[SL-N04] Speech of an unavailable select with an unavailable state passes the select speech check", () => {
    expectSelectSpeech([label, "combo box", "unavailable", placeholder], {
      value: placeholder,
      disabled: true,
    });
    expectSelectSpeech([`${label}, dimmed, ${placeholder}, pop up button`], {
      value: placeholder,
      disabled: true,
    });
  });

  test("[SL-N04] Speech of an unavailable select without an unavailable state fails the select speech check", () => {
    expectRejected(
      [label, "combo box", placeholder],
      { value: placeholder, disabled: true },
      "must speak an unavailable state",
    );
  });
});
