import { expect } from "vitest";
import {
  createControlSpeech,
  normalize,
  removePhrases,
  spokenStates,
} from "#support/native/speech.mjs";

/** Every control label in the default and segmented stories. */
const labels = ["Back", "Continue", "Map", "Hybrid", "Satellite"];

export const { expectControlSpeech, speechNaming } = createControlSpeech({
  labels,
});

/**
 * Whether `phrases` announce a list of `count` items, as NVDA ("list with 2
 * items") and VoiceOver ("list 2 items") speak it. Control labels are removed
 * first, leaving a marker so the words around them never join up.
 */
export function announcesListOf(phrases, count) {
  const words = removePhrases(normalize(phrases.join(" ")), labels);
  return new RegExp(
    `(?<!\\S)(?:list (?:with )?${count} items|${count} items list)(?!\\S)`,
  ).test(words);
}

/**
 * The words readers use for the state of a chosen segment: aria-pressed
 * ("pressed", or "selected" in VoiceOver) or aria-current ("current"). The
 * negated forms come first so "not pressed" is never read as "pressed".
 */
const currentStates = [
  ["not pressed", /\bnot pressed\b/],
  ["not selected", /\bnot selected\b/],
  ["pressed", /\bpressed\b/],
  ["selected", /\bselected\b/],
  ["current", /\bcurrent\b/],
];

/**
 * The words `phrases` speak for the segment labelled `label` include a
 * pressed, selected or current state and no negated one. Speech that also
 * names another control gives no state, so a neighbor's state never counts.
 */
export function expectCurrentSpeech(phrases, label) {
  const states = spokenStates(phrases, {
    name: label,
    otherNames: labels.filter((other) => other !== label),
    states: currentStates,
  });
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(states, context).not.toContain("not pressed");
  expect(states, context).not.toContain("not selected");
  expect(
    states.filter((state) =>
      ["pressed", "selected", "current"].includes(state),
    ),
    `${label} must be announced as the current choice. ${context}`,
  ).not.toEqual([]);
}
