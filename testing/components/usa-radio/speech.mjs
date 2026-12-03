import { expect } from "vitest";
import {
  normalize,
  spokenStates,
  unavailable,
} from "#support/native/speech.mjs";

const radioNames = [
  "sojourner truth",
  "frederick douglass",
  "booker t washington",
  "george washington carver",
  "first probe",
  "second probe",
];

const role = /\bradio button\b(?!\s+group)|\bradio\b(?!\s+(?:button|group))/;

const radioStates = [
  ["mixed", /\b(?:partially checked|half checked|mixed)\b/],
  ["unselected", /\b(?:not selected|unselected|not checked|unchecked)\b/],
  ["selected", /\b(?:selected|checked)\b/],
];

// An utterance containing another option cannot safely establish this radio's
// state, even if it also contains a matching state word.
export const spokenRadioState = (phrases, label) =>
  spokenStates(phrases, {
    name: label,
    otherNames: radioNames,
    states: radioStates,
  });

function expectRadioIdentity(
  phrases,
  label,
  { disabled = false, description } = {},
) {
  const words = normalize(phrases.join(" "));
  expect(words.length, JSON.stringify(phrases)).toBeGreaterThan(0);
  expect(words, JSON.stringify(phrases)).toContain(normalize(label));
  expect(words, JSON.stringify(phrases)).toMatch(role);
  expect(
    radioNames.filter(
      (name) => name !== normalize(label) && words.includes(name),
    ),
    JSON.stringify(phrases),
  ).toEqual([]);
  if (disabled) expect(words, JSON.stringify(phrases)).toMatch(unavailable);
  else expect(words, JSON.stringify(phrases)).not.toMatch(unavailable);
  if (description)
    expect(words, JSON.stringify(phrases)).toContain(normalize(description));
}

export function expectRadioSpeech(phrases, label, state, options) {
  expectRadioIdentity(phrases, label, options);
  expect(spokenRadioState(phrases, label), JSON.stringify(phrases)).toEqual([
    state,
  ]);
}

// Entry identifies the control; it does not infer an audible unselected state
// from missing words. VoiceOver can omit that word on a native unchecked radio.
// Callers separately assert unchecked DOM state and retained focus, then require
// an explicit selected-state announcement when a trusted key changes the value.
export function expectRadioEntrySpeech(phrases, label, options) {
  expectRadioIdentity(phrases, label, options);
  const states = spokenRadioState(phrases, label);
  if (states.length)
    expect(states, JSON.stringify(phrases)).toEqual(["unselected"]);
}

// NVDA can split a control's role/state and name across adjacent browse lines.
// Stop rather than attributing a phrase across another option or group.
export function firstRadioSpeech(steps) {
  let pending;
  for (const speech of steps) {
    const words = normalize(speech.join(" "));
    if (!words) continue;
    const hasRole = role.test(words);
    const hasTarget = words.includes("sojourner truth");
    if (pending) {
      if (hasRole || !/^sojourner truth(?:[\s,.:]|$)/.test(words))
        throw new Error(
          `Radio role/state was not followed by its label: ${JSON.stringify(steps)}`,
        );
      return [...pending, ...speech];
    }
    if (hasRole && hasTarget) return speech;
    if (
      /\b(?:frederick douglass|booker t washington|george washington carver)\b/.test(
        words,
      ) ||
      (hasTarget && !hasRole)
    )
      throw new Error(
        `Reader crossed the first radio without its name and role: ${JSON.stringify(steps)}`,
      );
    if (hasRole) pending = speech;
  }
  return undefined;
}
