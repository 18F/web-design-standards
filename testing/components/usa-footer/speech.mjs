import { readToLink } from "#support/native/link-walk.mjs";
import {
  awaitsGroupInteraction,
  normalize,
  phrase,
  removePhrases,
  speaksName,
  speechThroughLink,
  spokenEditRole,
  spokenStates,
} from "#support/native/speech.mjs";
import { pressToFocus } from "#support/native/tab-walk.mjs";

/**
 * Every link label the native tests read up to, longest first so a label
 * inside another is never read from it.
 */
const linkLabels = [
  "probe second link",
  "probe first link",
  "probe third link",
  "probe last link",
  "probe top link",
  "return to top",
  "primary link",
];

/**
 * Fixture text around the footer. "Page content comes before the footer"
 * holds the word "content", and no fixture text may supply a role.
 */
const fixtureText = [
  "page content comes before the footer",
  "footer test",
  "before footer",
  "after footer",
];

/**
 * The contentinfo role as NVDA ("content info landmark") and VoiceOver
 * ("content information") speak it, as a pattern.
 */
const contentinfoRole = "content ?info(?:rmation)?";

/**
 * The landmark roles as NVDA and VoiceOver speak them: NVDA says "content
 * info landmark" and "navigation landmark", VoiceOver "content information"
 * and "navigation".
 */
const landmarkRoles = {
  contentinfo: new RegExp(`\\b${contentinfoRole}\\b`),
  navigation: /\bnavigation\b/,
};

/**
 * The invalid state of a field, as NVDA ("invalid entry") and VoiceOver
 * ("invalid data") speak it.
 */
const invalidState = /\binvalid\b/;

/**
 * Normalized words with each of `phrases` replaced by a marker, so the words
 * on either side never join into a phrase nobody spoke.
 */
function wordsWithout(spoken, phrases) {
  return removePhrases(normalize(spoken.join(" ")), phrases);
}

/**
 * The speech of the cursor steps up to and including the first that reads
 * the link `label`. Each step is the phrase log of one cursor action.
 */
export const speechUntilLink = (steps, label) =>
  speechThroughLink(steps, label, linkLabels);

/**
 * VoiceOver can present a landmark or a list as a group the cursor must
 * enter: the last step spoke a landmark or list role but read no link. The
 * landmark names are removed first, so "Footer navigation" never supplies
 * the role.
 */
export const awaitsInteraction = (steps) =>
  awaitsGroupInteraction(steps, {
    labels: linkLabels,
    removed: [...fixtureText, "footer navigation", "reader probe"],
    roles: [contentinfoRole, "navigation", "list"],
  });

/**
 * Screen reader cursor steps from a start point to the next link: a
 * landmark, a list and the link, with one step spare.
 */
const maximumSteps = 4;

/**
 * Moves `reader`'s cursor from where it is until a step reads the link
 * `label`, or `maximumSteps` pass, entering a VoiceOver group once when the
 * cursor stops on one, as readToLink does.
 */
export const readToFooterLink = (reader, label) =>
  readToLink(reader, label, {
    labels: linkLabels,
    limit: maximumSteps,
    awaits: awaitsInteraction,
  });

/**
 * Whether speech announces the `role` landmark, "contentinfo" or
 * "navigation", and, when given, its `name`. The role word never comes from
 * the name or the fixture text.
 */
export function announcesLandmark(phrases, role, name) {
  const words = wordsWithout(phrases, fixtureText);
  if (name && !phrase(name).test(words)) return false;
  return landmarkRoles[role].test(name ? removePhrases(words, [name]) : words);
}

/**
 * Whether speech announces a list of `count` items, as NVDA ("list with 4
 * items") and VoiceOver ("list 4 items") speak it.
 */
export function announcesListOf(phrases, count) {
  return new RegExp(
    `\\blist (?:with )?${count} items\\b|\\b${count} items list\\b`,
  ).test(wordsWithout(phrases, [...linkLabels, ...fixtureText]));
}

/**
 * Whether speech calls the link `name` a link: the word "link" in a label
 * never counts, and speech that also names another link gives nothing.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenStates(phrases, {
    name,
    otherNames: linkLabels,
    states: [["link", /\blink\b/]],
  });

/**
 * Whether speech holds the whole sign-up reply `reply`, with its email
 * address as written or read out: NVDA reads "name@example.com" as "name at
 * example dot com". A period becomes "dot" only inside the address, where a
 * letter follows it, never at the end of a sentence.
 */
export function speaksReply(phrases, reply) {
  const readOut = reply.replace(/@/g, " at ").replace(/\.(?=\w)/g, " dot ");
  return [reply, readOut].some((form) => speaksName(phrases, form));
}

/**
 * What speech says of the field labeled `label` with the error `error`:
 * whether it speaks the error and, apart from it, the label, and which of
 * the edit role and the invalid state it gives. The error is removed first,
 * so a label inside it never counts, and neither text supplies a state.
 */
export function fieldSpeech(phrases, label, error) {
  const states = wordsWithout(phrases, [error, label]);
  return {
    error: phrase(error).test(normalize(phrases.join(" "))),
    label: phrase(label).test(wordsWithout(phrases, [error])),
    states: [
      ["edit", spokenEditRole],
      ["invalid", invalidState],
    ]
      .filter(([, pattern]) => pattern.test(states))
      .map(([state]) => state),
  };
}

/**
 * The focused control's label, tag and value, and the sign-up status
 * message's text. Serialized into the browser: no references outside the
 * function.
 */
export const focusState = () => ({
  label:
    document.activeElement.labels?.[0]?.textContent.trim() ??
    document.activeElement.textContent.trim(),
  tag: document.activeElement.tagName,
  value: document.activeElement.value ?? null,
  status: document.querySelector("#signup-status")?.textContent ?? null,
});

/**
 * Presses `key`, Tab by default, `presses` times from the focused control,
 * until `reader` focuses the control labeled `label`, and returns the last
 * press's speech.
 */
export const tabToControl = (reader, presses, label, { key = "Tab" } = {}) =>
  pressToFocus(
    reader,
    presses,
    { label },
    { key, focused: focusState, target: `"${label}"` },
  );
