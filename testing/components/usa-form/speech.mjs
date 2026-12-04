import { expect } from "vitest";
import { normalize, phrase, spokenEditRole } from "#support/native/speech.mjs";

/**
 * The state words of a field, as readers speak them. A password field is
 * masked: NVDA says "protected" and VoiceOver "secure text field" or "secure
 * edit text". An invalid field: NVDA says "invalid entry" and VoiceOver
 * "invalid data".
 */
const fieldStates = {
  required: /\brequired\b/,
  masked: /\b(?:protected|secure)\b/,
  invalid: /\binvalid\b/,
};

const buttonRole = /\bbutton\b/;

const speechContext = (phrases) => `Speech: ${JSON.stringify(phrases)}`;

/** The normalized words of `phrases`, which must be a list. */
function wordsOf(phrases) {
  const context = speechContext(phrases);
  expect(Array.isArray(phrases), `${context} must be a list`).toBe(true);
  return normalize(phrases.join(" "));
}

/**
 * One capture names the field `label` and speaks an edit role and no button
 * role. Each of `required`, `masked` and `invalid` set to true must be spoken
 * and each set to false must not be; one left out is not checked. State
 * words are read only after removing the label and `description`, so a
 * label never supplies a state. With `description`, the capture also speaks
 * it. Readers speak punctuation differently, or not at all, so texts are
 * compared as letters and digits only.
 */
export function expectFieldSpeech(phrases, label, options = {}) {
  const { description, ...states } = options;
  const context = speechContext(phrases);
  const words = wordsOf(phrases);
  expect(words, `${context} must name the field "${label}"`).toMatch(
    phrase(label),
  );
  if (description)
    expect(words, `${context} must speak "${description}"`).toMatch(
      phrase(description),
    );
  const rest = [label, description]
    .filter(Boolean)
    .reduce((left, text) => left.replace(phrase(text, "g"), " "), words);
  expect(rest, `${context} must speak an edit role`).toMatch(spokenEditRole);
  expect(rest, `${context} must not speak a button role`).not.toMatch(
    buttonRole,
  );
  for (const [state, spoken] of Object.entries(states)) {
    if (spoken === undefined) continue;
    if (spoken)
      expect(rest, `${context} must speak the ${state} state`).toMatch(
        fieldStates[state],
      );
    else
      expect(rest, `${context} must not speak the ${state} state`).not.toMatch(
        fieldStates[state],
      );
  }
}

/**
 * One capture names the button `name` and speaks a button role and no edit
 * role, once the name is removed.
 */
export function expectButtonSpeech(phrases, name) {
  const context = speechContext(phrases);
  const words = wordsOf(phrases);
  expect(words, `${context} must name the button "${name}"`).toMatch(
    phrase(name),
  );
  const rest = words.replace(phrase(name, "g"), " ");
  expect(rest, `${context} must speak a button role`).toMatch(buttonRole);
  expect(rest, `${context} must not speak an edit role`).not.toMatch(
    spokenEditRole,
  );
}

/**
 * One capture speaks the status message `message` whole, compared as letters
 * and digits only.
 */
export function expectStatusSpeech(phrases, message) {
  const context = speechContext(phrases);
  expect(wordsOf(phrases), `${context} must speak "${message}"`).toMatch(
    phrase(message),
  );
}
