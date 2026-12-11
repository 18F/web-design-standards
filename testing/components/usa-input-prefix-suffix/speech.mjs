import { expect } from "vitest";
import {
  normalize,
  phrase,
  spokenEditRole,
  timesSpoken,
  unavailable,
} from "#support/native/speech.mjs";

/**
 * What a reader speaks when an affix hidden with aria-hidden leaks into
 * speech: the prefix icon's image role, which NVDA calls "graphic" and
 * VoiceOver "image" (the sprite symbol has no title to name it), or the
 * suffix's unit "lbs.".
 */
const affixSpeech = {
  prefix: { name: "prefix icon", pattern: /\b(?:graphic|image)\b/ },
  suffix: { name: "suffix", pattern: /\blbs\b/ },
};

const speechContext = (phrases) => `Speech: ${JSON.stringify(phrases)}`;

/** One capture speaks nothing of the affix painted beside `field`. */
export function expectNoAffixSpeech(phrases, field) {
  const context = speechContext(phrases);
  expect(Array.isArray(phrases), `${context} must be a list`).toBe(true);
  const { name, pattern } = affixSpeech[field.affix];
  expect(
    normalize(phrases.join(" ")),
    `${context} must not speak the ${name}`,
  ).not.toMatch(pattern);
}

/**
 * One capture names `field` by its label, with an edit role and nothing of
 * its affix. `value`, when given, is spoken exactly once. `disabled` speech
 * has an unavailable state; other speech has none. `errorText`, when given,
 * is spoken too. Readers speak punctuation differently, or not at all, so
 * texts are compared as letters and digits only.
 */
export function expectFieldSpeech(
  phrases,
  field,
  { value, disabled = false, errorText } = {},
) {
  const context = speechContext(phrases);
  expectNoAffixSpeech(phrases, field);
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
  if (errorText)
    expect(words, `${context} must speak the error`).toMatch(phrase(errorText));
  if (disabled)
    expect(words, `${context} must speak an unavailable state`).toMatch(
      unavailable,
    );
  else
    expect(words, `${context} must not speak an unavailable state`).not.toMatch(
      unavailable,
    );
}
