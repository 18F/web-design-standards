import { expect } from "vitest";
import {
  normalize,
  speaksName,
  spokenEditRole,
} from "#support/native/speech.mjs";

const buttonRole = /\bbutton\b/;

/**
 * The speech names the field `name`, gives it an edit role and no button
 * role. The native tests use the Spanish stories, whose word "Buscar" never
 * comes from the "search" of a landmark, a role or a region name.
 */
export function expectFieldSpeech(phrases, name) {
  const words = normalize(phrases.join(" "));
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(speaksName(phrases, name), `Field name. ${context}`).toBe(true);
  expect(words, `Field role. ${context}`).toMatch(spokenEditRole);
  expect(words, `Button role. ${context}`).not.toMatch(buttonRole);
}

/** The speech names the button `name`, gives it a button role and no edit role. */
export function expectButtonSpeech(phrases, name) {
  const words = normalize(phrases.join(" "));
  const context = `Speech: ${JSON.stringify(phrases)}`;
  expect(speaksName(phrases, name), `Button name. ${context}`).toBe(true);
  expect(words, `Button role. ${context}`).toMatch(buttonRole);
  expect(words, `Field role. ${context}`).not.toMatch(spokenEditRole);
}
