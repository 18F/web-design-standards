import { expect } from "vitest";
import { normalize, spokenExpandedState } from "#support/native/speech.mjs";
import { titles } from "#components/usa-accordion/assertions.mjs";

const role = /\bbutton\b/;
/** A menu, toggle or popup button is a different control from a disclosure. */
const otherButtonRole =
  /\b(?:menu|toggle|pop ?up) button\b|\bbutton (?:menu|submenu)\b/;

/**
 * The speech names exactly this accordion button, gives it a plain button role
 * and speaks exactly one expanded state.
 */
export function expectAccordionButtonSpeech(phrases, title, state) {
  const words = normalize(phrases.join(" "));
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(words.length, context).toBeGreaterThan(0);
  expect(words, context).toContain(normalize(title));
  expect(words, context).toMatch(role);
  expect(words, context).not.toMatch(otherButtonRole);
  expect(spokenExpandedState(phrases, title, titles), context).toEqual([state]);
}

/**
 * After Enter or Space activates a button whose name and role were already
 * spoken, the reader may speak only the new state. It must speak that state
 * alone, and never another button's name.
 */
export function expectStateChangeSpeech(phrases, title, state) {
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(normalize(phrases.join(" ")).length, context).toBeGreaterThan(0);
  expect(spokenExpandedState(phrases, title, titles), context).toEqual([state]);
}
