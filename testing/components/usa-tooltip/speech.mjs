import { expect } from "vitest";
import { normalize, phrase } from "#support/native/speech.mjs";

const roles = {
  button: /(?<!\S)button(?!\S)/,
  link: /(?<!\S)link(?!\S)/,
};

/**
 * The speech for the trigger labelled `label` names it, speaks `role` and not
 * the other role, and speaks `tooltip` as well, read only after the label is
 * removed once, so a tooltip whose words sit inside the label ("Top" in "Show
 * on top") is never taken from the name. Speech that names one of
 * `otherLabels` has crossed into another trigger and fails.
 */
export function expectTriggerSpeech(
  phrases,
  { label, role, tooltip, otherLabels = [] },
) {
  const spoken = normalize(phrases.join(" "));
  const context = `Speech: ${JSON.stringify(phrases)}`;
  const otherRole = role === "button" ? "link" : "button";
  expect(spoken.length, `Nothing was spoken. ${context}`).toBeGreaterThan(0);
  expect(spoken, `The label must be spoken. ${context}`).toMatch(phrase(label));
  expect(
    otherLabels.filter((other) => phrase(other).test(spoken)),
    `No other trigger may be spoken. ${context}`,
  ).toEqual([]);
  const rest = spoken.replace(phrase(label), " ");
  expect(rest, `The ${role} role must be spoken. ${context}`).toMatch(
    roles[role],
  );
  expect(rest, `No ${otherRole} role may be spoken. ${context}`).not.toMatch(
    roles[otherRole],
  );
  expect(rest, `The tooltip text must be spoken. ${context}`).toMatch(
    phrase(tooltip),
  );
}
