import { expect } from "vitest";
import {
  expectComboboxSpeech,
  normalize,
  speechContext,
  unavailable,
  wordsFrom,
} from "#support/native/speech.mjs";

/**
 * The combo box check from `expectComboboxSpeech`, for the shipped "Select a
 * fruit" label unless `label` is given.
 */
export function expectComboSpeech(
  phrases,
  { label = "Select a fruit", ...options } = {},
) {
  expectComboboxSpeech(phrases, { label, ...options });
}

/** Readers may omit the word "option" when they announce its position. */
export function expectOptionSpeech(phrases, label, position, size) {
  const words = wordsFrom(phrases);
  const context = speechContext(phrases);
  expect(words, `${context} must name the option`).toContain(normalize(label));
  expect(words, `${context} must speak the option role or position`).toMatch(
    new RegExp(`\\b(?:option|${position} of ${size})\\b`),
  );
  expect(words, `${context} must not speak an unavailable state`).not.toMatch(
    unavailable,
  );
}

export function expectValueSpeech(phrases, value) {
  const words = wordsFrom(phrases);
  const context = speechContext(phrases);
  expect(words, `${context} must speak the value`).toContain(normalize(value));
  expect(words, `${context} must not speak an unavailable state`).not.toMatch(
    unavailable,
  );
}

export function expectClearButtonSpeech(phrases) {
  const words = wordsFrom(phrases);
  const context = speechContext(phrases);
  expect(words, `${context} must name the clear button`).toContain(
    "clear the select contents",
  );
  expect(words, `${context} must speak a button role`).toMatch(/\bbutton\b/);
  expect(words, `${context} must not speak an unavailable state`).not.toMatch(
    unavailable,
  );
}
