import { expect } from "vitest";
import {
  normalize,
  phrase,
  spokenEditRole,
  timesSpoken,
  unavailable,
} from "#support/native/speech.mjs";

const speechContext = (phrases) => `Speech: ${JSON.stringify(phrases)}`;

/** One capture is a list that speaks `errorText`. */
export function expectErrorSpeech(phrases, errorText) {
  const context = speechContext(phrases);
  expect(Array.isArray(phrases), `${context} must be a list`).toBe(true);
  expect(
    normalize(phrases.join(" ")),
    `${context} must speak the error`,
  ).toMatch(phrase(errorText));
}

/**
 * One capture names `field` by its label, with an edit role. `value`, when
 * given, is spoken exactly once. `errorText`, when given, is spoken too.
 * `disabled` speech has an unavailable state; other speech has none. Readers
 * speak punctuation differently, or not at all, so texts are compared as
 * letters and digits only.
 */
export function expectFieldSpeech(
  phrases,
  field,
  { value, disabled = false, errorText } = {},
) {
  const context = speechContext(phrases);
  expect(Array.isArray(phrases), `${context} must be a list`).toBe(true);
  const words = normalize(phrases.join(" "));
  expect(words, `${context} must name the field "${field.label}"`).toMatch(
    phrase(field.label),
  );
  expect(words, `${context} must speak an edit role`).toMatch(spokenEditRole);
  if (value !== undefined)
    expect(
      timesSpoken(phrases, value),
      `${context} must speak the value "${value}" once`,
    ).toBe(1);
  if (errorText) expectErrorSpeech(phrases, errorText);
  if (disabled)
    expect(words, `${context} must speak an unavailable state`).toMatch(
      unavailable,
    );
  else
    expect(words, `${context} must not speak an unavailable state`).not.toMatch(
      unavailable,
    );
}
