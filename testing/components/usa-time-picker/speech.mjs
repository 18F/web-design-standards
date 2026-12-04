import { expect } from "vitest";
import {
  expectComboboxSpeech,
  speechContext,
  unavailable,
  wordsFrom,
} from "#support/native/speech.mjs";
import { timePickerLabel } from "#components/usa-time-picker/assertions.mjs";

/**
 * Whole-word speech of a listed time such as "1:00pm". Readers may space the
 * am or pm, spell it "p.m.", or say "colon" between hour and minutes, so
 * normalized speech of "1:00pm", "1:00 PM", "1 colon 00 p.m." all match.
 */
export function timePhrase(name) {
  const parts = name.match(/^(\d{1,2}):(\d{2})([ap])m$/);
  if (!parts) throw new Error(`Not a listed time: ${JSON.stringify(name)}`);
  const [, hour, minute, period] = parts;
  return new RegExp(
    `(?<!\\S)${hour} (?:colon )?${minute} ?${period} ?m(?!\\S)`,
  );
}

/**
 * The time picker combo box check: the label, role and states as
 * expectComboboxSpeech reads them, with `value` matched as a spoken time.
 */
export function expectTimePickerSpeech(phrases, { value, ...options } = {}) {
  expectComboboxSpeech(phrases, { label: timePickerLabel, ...options });
  if (value !== undefined) expectTimeValueSpeech(phrases, value);
}

/** Readers may omit the word "option" when they announce its position. */
export function expectTimeOptionSpeech(phrases, name, position, size) {
  const words = wordsFrom(phrases);
  const context = speechContext(phrases);
  expect(words, `${context} must speak the time`).toMatch(timePhrase(name));
  expect(words, `${context} must speak the option role or position`).toMatch(
    new RegExp(`\\b(?:option|${position} of ${size})\\b`),
  );
  expect(words, `${context} must not speak an unavailable state`).not.toMatch(
    unavailable,
  );
}

export function expectTimeValueSpeech(phrases, name) {
  const words = wordsFrom(phrases);
  const context = speechContext(phrases);
  expect(words, `${context} must speak the time`).toMatch(timePhrase(name));
  expect(words, `${context} must not speak an unavailable state`).not.toMatch(
    unavailable,
  );
}
