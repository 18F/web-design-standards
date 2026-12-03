import { expect } from "vitest";
import {
  createControlSpeech,
  normalize,
  phrase,
  removePhrases,
  speaksName,
} from "#support/native/speech.mjs";

/**
 * The shared control speech checks. expectIconControlSpeech always passes the
 * names it rules out, and speechNaming reads no labels, so the factory needs
 * no demo labels.
 */
const { expectControlSpeech, speechNaming } = createControlSpeech({
  labels: [],
});

/** The image role, as NVDA ("graphic") and VoiceOver ("image") speak it. */
const imageRole = /\b(?:image|graphic)\b/;

/** The sentinel after the example, where a browse walk has read it all. */
const afterExample = "after icons";

/** Every phrase of `phrases` as one string of normalized words. */
const wordsOf = (phrases) => normalize(phrases.join(" "));

/** A browse step that speaks only the image role, with no name. */
const imageRoleOnly = /^(?:image|graphic)(?: (?:image|graphic))*$/;

/**
 * The speech a browse walk gives the image named `name`: the first step that
 * speaks the name, joined to the step before it when that step speaks only
 * the image role. A step that names something else never lends its role.
 * Returns an empty list when no step names the image. The shared browse
 * naming walks the steps, with the image role as its role-only step.
 */
export const imageSpeech = (steps, name) =>
  speechNaming(steps, name, { roleOnly: imageRoleOnly }) ?? [];

/** Whether a browse walk has reached the sentinel after the example. */
export const passedExample = (steps) =>
  steps.some((step) => speaksName(step, afterExample));

/**
 * `phrases` name the image `name` and speak the image role, read only after
 * removing the name, and name none of `otherNames`, so the role never comes
 * from another image's speech.
 */
export function expectImageSpeech(phrases, name, otherNames = []) {
  const context = `Speech: ${JSON.stringify(phrases)}`;
  const words = wordsOf(phrases);
  expect(words.length, context).toBeGreaterThan(0);
  expect(
    speaksName(phrases, name),
    `The speech must name ${name}. ${context}`,
  ).toBe(true);
  expect(
    otherNames.filter((other) => speaksName(phrases, other)),
    `Other images named. ${context}`,
  ).toEqual([]);
  expect(
    removePhrases(words, [name]),
    `The speech must announce an image role. ${context}`,
  ).toMatch(imageRole);
}

/** What follows the sizes story's paragraphs: its table or the sentinel. */
const afterParagraphs = /\b(?:table|modifier|after icons)\b/;

/**
 * The walk through the sizes story's paragraphs: every step after the
 * sentinel up to the step that reaches the sizes table (the table itself or
 * its "Modifier" column header) or the sentinel after the example. `reads`
 * counts how often the steps, joined in order, speak `text`, so a paragraph
 * read in two steps still counts once.
 */
export function paragraphSpeech(steps, text) {
  const segment = [];
  let ended = false;
  for (const step of steps) {
    if (afterParagraphs.test(wordsOf(step))) {
      ended = true;
      break;
    }
    segment.push(step);
  }
  const phrases = segment.flat();
  const reads = wordsOf(phrases).match(phrase(text, "g"))?.length ?? 0;
  return { ended, reads, phrases };
}

/**
 * The walk read `text` at least `count` times and reached what follows it,
 * and none of its speech announces an image role, so the hidden icons beside
 * the text add nothing to it.
 */
export function expectSilentIcons(reading, text, count) {
  const context = `Speech: ${JSON.stringify(reading.phrases)}`;
  expect(reading.ended, `The walk must pass the paragraphs. ${context}`).toBe(
    true,
  );
  expect(reading.reads, `Paragraphs read. ${context}`).toBeGreaterThanOrEqual(
    count,
  );
  expect(
    removePhrases(wordsOf(reading.phrases), [text]),
    `The speech must announce no image. ${context}`,
  ).not.toMatch(imageRole);
}

/**
 * `phrases` name the control `name`, speak its `role` (button or link) and
 * not the other one, name none of `otherNames`, report no unavailable state
 * and announce no image role, so its hidden icon adds nothing to it. The
 * shared control speech check reads the speech, with the image role as a
 * pattern it must not match.
 */
export const expectIconControlSpeech = (phrases, name, role, otherNames = []) =>
  expectControlSpeech(phrases, name, role, {
    otherNames,
    unspoken: { image: imageRole },
  });
