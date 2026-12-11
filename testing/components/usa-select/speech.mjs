import { expect } from "vitest";
import {
  normalize,
  phrase,
  speechContext,
  spokenEditRole,
  spokenExpandedState,
  unavailable,
} from "#support/native/speech.mjs";
import {
  label,
  multipleOptions,
  singleOptions,
} from "#components/usa-select/select.mjs";

/** NVDA says "combo box" for a select; VoiceOver says "pop up button". */
const selectRole = /\b(?:combo box|pop ?up button)\b/;

/** NVDA says "list" for a select that allows several choices; VoiceOver says "list box". */
const listRole = /\blist(?: box)?\b/;

/**
 * Option texts such as "Option C - A longer text option than the select box"
 * hold words near role words, so the label and every option text are removed
 * before a role word is read.
 */
const names = [label, ...new Set([...singleOptions, ...multipleOptions])]
  .map(normalize)
  .filter(Boolean)
  .sort((first, second) => second.length - first.length);

function roleWords(speech) {
  return names.reduce(
    (remaining, name) => remaining.replace(phrase(name, "g"), " "),
    normalize(speech.join(" ")),
  );
}

export const hasSelectRole = (speech) => selectRole.test(roleWords(speech));

export const hasListRole = (speech) => {
  const words = roleWords(speech);
  return listRole.test(words) && !selectRole.test(words);
};

/**
 * One capture names the label, speaks the role of a collapsed select, or of
 * a list when `multiple`, never an edit role, speaks `value` when given, never
 * says the select is expanded, and says unavailable only when `disabled`.
 */
export function expectSelectSpeech(
  phrases,
  { value, multiple = false, disabled = false } = {},
) {
  const context = speechContext(phrases);
  const words = normalize(phrases.join(" "));
  expect(words, `${context} must name the label`).toMatch(phrase(label));
  if (multiple)
    expect(hasListRole(phrases), `${context} must speak a list role`).toBe(
      true,
    );
  else
    expect(hasSelectRole(phrases), `${context} must speak a select role`).toBe(
      true,
    );
  expect(
    roleWords(phrases),
    `${context} must not speak an edit role`,
  ).not.toMatch(spokenEditRole);
  if (value !== undefined)
    expect(words, `${context} must speak the value`).toMatch(phrase(value));
  expect(
    spokenExpandedState(phrases, label),
    `${context} must not speak an expanded state`,
  ).not.toContain("expanded");
  if (disabled)
    expect(words, `${context} must speak an unavailable state`).toMatch(
      unavailable,
    );
  else
    expect(words, `${context} must not speak an unavailable state`).not.toMatch(
      unavailable,
    );
}
