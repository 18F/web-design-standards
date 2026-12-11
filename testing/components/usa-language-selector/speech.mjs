import { expect } from "vitest";
import { normalize, speaksName } from "#support/native/speech.mjs";

const buttonRole = /\bbutton\b/;
const linkRole = /\blink\b/;

/**
 * The Languages button's name and the other controls a capture near the
 * button can name, the sentinels around the example, as the shared
 * disclosure button and state change checks take them. Speech that names
 * one of `otherNames` cannot be attributed to the button.
 */
export const languagesButton = {
  name: "Languages",
  otherNames: ["Before language selector", "After language selector"],
};

/**
 * The speech names the link by `english`, the English name in its text,
 * gives it a link role and no button role. A reader may speak the native
 * name in that language's voice, so only the English name is matched.
 */
export function expectLanguageLinkSpeech(phrases, english) {
  const words = normalize(phrases.join(" "));
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(speaksName(phrases, english), `Link name. ${context}`).toBe(true);
  expect(words, `Link role. ${context}`).toMatch(linkRole);
  expect(words, `Button role. ${context}`).not.toMatch(buttonRole);
}
