import { describe, expect, test } from "vitest";
import { reviewErrors } from "#components/usa-text-input/fixture.mjs";
import {
  input,
  shippedError,
  textarea,
} from "#components/usa-text-input/fields.mjs";
import {
  expectErrorSpeech,
  expectFieldSpeech,
} from "#components/usa-text-input/speech.mjs";

const expectRejected = (phrases, field, options, failure) =>
  expect(() => expectFieldSpeech(phrases, field, options)).toThrow(failure);

const reviewError = reviewErrors[input.id];

/**
 * Controls for the field and error speech parsers the native tests use.
 * Scenario: input and textarea speech in each reader's phrasing, then empty,
 * without an edit role, with the value missing or repeated, with and without
 * an unavailable state and with and without the error.
 * Expected: the field speech check accepts only speech that names the label
 * and an edit role, speaks a given value once and a given error, and speaks
 * unavailable only for an unavailable field.
 */
describe("field speech", { tags: ["control"] }, () => {
  test("[TI-N01] Each reader's phrasing of both fields passes the field speech check", () => {
    expectFieldSpeech([input.label, "edit"], input);
    expectFieldSpeech([`${input.label}, edit text`], input);
    expectFieldSpeech([`${input.label}, text field`], input);
    expectFieldSpeech([textarea.label, "multi line edit"], textarea);
    expectFieldSpeech([`${textarea.label}, text entry area`], textarea);
  });

  test("[TI-N01] Empty speech fails the field speech check", () => {
    expectRejected([], input, {}, /^Speech: \[\] must name the field/);
  });

  test("[TI-N01] Speech naming the other field fails the field speech check", () => {
    expectRejected(
      [textarea.label, "multi line edit"],
      input,
      {},
      `must name the field "${input.label}"`,
    );
  });

  test("[TI-N01] Speech without an edit role fails the field speech check", () => {
    expectRejected([input.label], input, {}, "must speak an edit role");
  });

  test("[TI-N02] The field speech check accepts the value spoken once and rejects it missing or repeated", () => {
    expectFieldSpeech([input.label, "edit", input.text], input, {
      value: input.text,
    });
    expectFieldSpeech([`${input.label}, edit text, Jordan Lee`], input, {
      value: input.text,
    });
    expectRejected(
      [input.label, "edit"],
      input,
      { value: input.text },
      `must speak the value "${input.text}" once`,
    );
    expectRejected(
      [input.label, "edit", input.text, input.text],
      input,
      { value: input.text },
      `must speak the value "${input.text}" once`,
    );
  });

  test("[TI-N03] The field speech check accepts unavailable speech for an unavailable field and rejects it otherwise", () => {
    const speech = [input.label, "edit", "dimmed"];
    expectFieldSpeech(speech, input, { disabled: true });
    expectFieldSpeech(
      [textarea.label, "multi line edit unavailable"],
      textarea,
      {
        disabled: true,
      },
    );
    expectRejected(speech, input, {}, "must not speak an unavailable state");
    expectRejected(
      [input.label, "edit"],
      input,
      { disabled: true },
      "must speak an unavailable state",
    );
  });

  test("[TI-N04] Speech with the error passes the field speech check", () => {
    expectFieldSpeech([input.label, "edit", shippedError], input, {
      errorText: shippedError,
    });
    expectFieldSpeech([`${input.label}, edit text, ${shippedError}.`], input, {
      errorText: shippedError,
    });
  });

  test("[TI-N04] Speech without the error fails the field speech check", () => {
    expectRejected(
      [input.label, "edit"],
      input,
      { errorText: shippedError },
      "must speak the error",
    );
  });

  test("[TI-N05] The error speech check accepts the inserted error and rejects other speech", () => {
    expectErrorSpeech([reviewError], reviewError);
    expectErrorSpeech(["alert", reviewError.replace(".", "")], reviewError);
    expect(() => expectErrorSpeech([], reviewError)).toThrow(
      /^Speech: \[\] must speak the error/,
    );
    expect(() =>
      expectErrorSpeech([reviewErrors[textarea.id]], reviewError),
    ).toThrow("must speak the error");
  });
});
