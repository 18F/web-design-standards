import { expect } from "vitest";
import {
  normalize,
  phrase,
  spokenEditRole,
  unavailable,
} from "#support/native/speech.mjs";

/**
 * One capture names a date field by its `label` and never by one of
 * `otherLabels`, with an edit role, the mm/dd/yyyy format hint and no
 * unavailable state. Readers speak the slashes differently, or not at all, so
 * the hint is compared as letters only.
 */
export function expectFieldSpeech(phrases, label, { otherLabels = [] } = {}) {
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(Array.isArray(phrases), `${context} must be a list`).toBe(true);
  const words = normalize(phrases.join(" "));
  expect(words, `${context} must name the field "${label}"`).toMatch(
    phrase(label),
  );
  for (const other of otherLabels)
    expect(words, `${context} must not name the field "${other}"`).not.toMatch(
      phrase(other),
    );
  expect(words, `${context} must speak an edit role`).toMatch(spokenEditRole);
  expect(
    words.replace(/\b(?:forward )?slash\b/g, "").replace(/[^a-z]/g, ""),
    `${context} must speak the mm/dd/yyyy format hint`,
  ).toMatch(/mmddyyyy/);
  expect(words, `${context} must not speak an unavailable state`).not.toMatch(
    unavailable,
  );
}
