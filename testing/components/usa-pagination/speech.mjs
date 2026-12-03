import {
  normalize,
  phrase,
  removePhrases,
  spokenStates,
} from "#support/native/speech.mjs";
import { statusPages } from "#components/usa-pagination/fixture.mjs";
import { overflowLabel } from "#components/usa-pagination/pagination.mjs";

/**
 * Every control name the native tests meet on the pages, longest first so
 * "Last page, page 24" is never read as "Page 24" and "Probe page 1" never
 * as "Page 1". Whole-word matching keeps "Page 1" out of "Page 10".
 */
const controlNames = [
  "last page page 24",
  "previous page",
  "probe page 1",
  "probe page 2",
  "probe page 3",
  "update probe",
  "next page",
  "page 1",
  "page 9",
  "page 10",
  "page 11",
  "page 12",
  "page 24",
].sort((first, second) => second.length - first.length);
/**
 * Fixture text around the examples. The heading and sentinels contain the
 * word "pagination" or "paginations", which is not the landmark name.
 */
const fixtureText = [
  "pagination test",
  "before paginations",
  "after paginations",
];

/**
 * An ellipsis item as a reader can give it: the template's name, "ellipsis
 * indicating non-visible pages", the words "ellipsis" or "dot dot dot" for
 * its glyph, or the glyph itself, "…" or three dots, as the phrase log can
 * keep it. Normalized words keep no punctuation, so the glyph is read from
 * the phrases as spoken.
 */
const ellipsisWords = /\b(?:ellipsis|dot dot dot)\b/;
const ellipsisGlyph = /…|\.\s*\.\s*\./;

/** Whether one cursor step speaks an ellipsis item. */
const speaksEllipsis = (step) =>
  ellipsisGlyph.test(step.join(" ")) ||
  ellipsisWords.test(normalize(step.join(" ")));

/** The control names one cursor step speaks, as normalized words. */
function controlsRead(step) {
  let words = normalize(step.join(" "));
  const read = [];
  for (const name of controlNames) {
    if (phrase(name).test(words)) read.push(name);
    words = removePhrases(words, [name]);
  }
  return read;
}

/**
 * The speech of the cursor steps up to and including the first step that
 * reads the control `name`. Each step is the phrase log of exactly one
 * screen reader cursor action.
 */
export function speechUntilControl(steps, name) {
  const index = steps.findIndex((step) =>
    controlsRead(step).includes(normalize(name)),
  );
  return index === -1
    ? { reached: false, phrases: steps.flat() }
    : { reached: true, phrases: steps.slice(0, index + 1).flat() };
}

/**
 * VoiceOver can present a landmark or a list as a group that the cursor must
 * enter. The last step announced a landmark or a list role but read no
 * control and no ellipsis item, which a walk passes rather than enters.
 */
export function awaitsInteraction(steps) {
  const last = steps.at(-1) ?? [];
  if (controlsRead(last).length || speaksEllipsis(last)) return false;
  const words = removePhrases(normalize(last.join(" ")), [
    ...fixtureText,
    "reader probe",
  ]);
  return /\b(?:navigation|list)\b/.test(words);
}

/** The ellipsis item in a reading of the list. */
export const ellipsisItem = "…";

/**
 * Roles that a step reading no control must not speak: a link or button, a
 * click action, or an image, which NVDA calls a "graphic" and VoiceOver an
 * "image", either one "unlabeled" when it has no name.
 */
const strayRoles = [
  ["link", /\blink\b/],
  ["button", /\bbutton\b/],
  ["clickable", /\bclickable\b/],
  ["image", /\b(?:image|graphic)\b/],
];

/**
 * What the cursor steps read of a pagination list. `items` are its items in
 * the order read: each control name a step speaks, as normalized words, and
 * `ellipsisItem` for a step that speaks an ellipsis item and no control. A
 * step that names a control never counts as the ellipsis, so an ellipsis
 * read as part of a link or button is missing from `items`. A step that
 * speaks the ellipsis right after another one continues the same item, as
 * when a reader reads its name and its glyph apart, so it adds nothing.
 * `strays` are the roles spoken, once the list's first item has been read,
 * by steps that name no control, so an ellipsis item announced as a link or
 * an unlabeled image is caught. The template's name never supplies a role.
 */
export function listReading(steps) {
  const items = [];
  const strays = [];
  for (const step of steps) {
    const controls = controlsRead(step);
    if (controls.length) {
      items.push(...controls);
      continue;
    }
    if (speaksEllipsis(step) && items.at(-1) !== ellipsisItem)
      items.push(ellipsisItem);
    if (items.length)
      strays.push(
        ...spokenStates(step, { name: overflowLabel, states: strayRoles }),
      );
  }
  return { items, strays };
}

/**
 * Whether speech names the landmark `name` and speaks the navigation role,
 * as NVDA ("navigation landmark") and VoiceOver ("navigation") do. Neither
 * the name nor the role ever comes from the fixture text.
 */
export function announcesLandmark(phrases, name) {
  const words = removePhrases(normalize(phrases.join(" ")), fixtureText);
  return (
    phrase(name).test(words) &&
    /\bnavigation\b/.test(removePhrases(words, [name]))
  );
}

/**
 * The roles speech gives the control `name`, read as `spokenStates` reads
 * them: the word "page" or "link" in a name never counts, and speech that
 * also names another control gives nothing.
 */
export const spokenControlRole = (phrases, name) =>
  spokenStates(phrases, {
    name,
    otherNames: controlNames,
    states: [
      ["link", /\blink\b/],
      ["button", /\bbutton\b/],
    ],
  });

/**
 * The current state speech gives the control `name`: NVDA and VoiceOver say
 * "current page" for aria-current="page" and "current" for other values.
 */
export const spokenCurrentState = (phrases, name) =>
  spokenStates(phrases, {
    name,
    otherNames: controlNames,
    states: [["current", /\bcurrent\b/]],
  });

/** The consumer's status message, "Page <number> of <statusPages>". */
const pageMessage = new RegExp(`\\bpage \\d+ of ${statusPages}\\b`, "g");

/**
 * Every page message from the consumer's status region, in the order
 * spoken, as normalized words.
 */
export const spokenPageMessages = (phrases) =>
  [...normalize(phrases.join(" ")).matchAll(pageMessage)].map(
    ([message]) => message,
  );
