import {
  announcesListWithItems,
  normalize,
  phrase,
  removePhrases,
} from "#support/native/speech.mjs";

/**
 * Item, heading and fixture text on the pages. Several contain the word
 * "list", so they are removed before looking for the spoken list role. Longer
 * phrases come first so an item is never read as its heading.
 */
const items = [
  "unordered list item",
  "ordered list item",
  "unstyled list item",
  "probe item",
];
const headings = [
  "unordered list",
  "ordered list",
  "unstyled list",
  "reader probe",
];
const fixtureText = ["before lists", "after lists", "list test"];

const has = (words, spoken) => phrase(spoken).test(words);

/**
 * Whether a stretch of speech announces a list of `count` items, read by
 * announcesListWithItems. The list fixture's item, heading and fixture text is
 * removed first, so it never supplies the word "list", and so is any phrase in
 * `exclude`.
 */
export const announcesListOf = (phrases, count, { exclude = [] } = {}) =>
  announcesListWithItems(phrases, count, {
    exclude: [...items, ...headings, ...fixtureText, ...exclude],
  });

/**
 * Whether a stretch of speech announces a list of three items. `exclude` is
 * as announcesListOf takes it.
 */
export const announcesListOfThree = (phrases, options) =>
  announcesListOf(phrases, 3, options);

/**
 * The speech that belongs to one example. Each step is the phrase log of
 * exactly one screen reader cursor action. The example's speech is every step
 * after the step that reads its heading, up to the step that reaches another
 * heading or the end of the fixture. `visits` counts the steps that read one
 * of its items.
 */
export function listSpeech(steps, heading, item) {
  const others = [
    ...headings.filter((other) => other !== heading),
    "after lists",
  ];
  const segment = [];
  let entered = false;
  let ended = false;
  for (const step of steps) {
    const words = removePhrases(normalize(step.join(" ")), items);
    if (!entered) {
      entered = has(words, heading);
      continue;
    }
    if (others.some((other) => has(words, other))) {
      ended = true;
      break;
    }
    segment.push(step);
  }
  const visits = segment.filter((step) =>
    has(normalize(step.join(" ")), item),
  ).length;
  return { entered, ended, visits, phrases: segment.flat(), segment };
}
