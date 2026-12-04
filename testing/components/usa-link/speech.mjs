import { spokenStates } from "#support/native/speech.mjs";

/**
 * Every link label the native tests can hear: the default story's and the
 * probe's. `spokenStates` reads the longest first, so "a text link" is never
 * taken out of "a text link on a dark background".
 */
const linkLabels = [
  "a text link on a dark background",
  "a visited link",
  "a text link",
  "external website",
  "probe link",
  "this",
];

/**
 * Fixture and sentence text holding a word the checks listen for: the
 * heading, the sentences around the external links and the probe's heading.
 * Speech that reads one of them is reading the page, not announcing one
 * link, and gives nothing.
 */
const surroundingText = [
  "link test",
  "this is a link that opens in",
  "tab and goes to an",
  "is an alternate external text link on a dark background",
  "link probe",
];

/**
 * What a link announcement says besides the link's own text: the hidden
 * labels `external-link.scss` generates, "External." and "External, opens in
 * a new tab.", and the link role. "opens in a new tab" is read before
 * "external" so each is counted once.
 */
const linkWords = [
  ["opens in a new tab", /\bopens in a new tab\b/],
  ["external", /\bexternal\b/],
  ["link", /\blink\b/],
];

/**
 * The hidden label words and link role speech gives the link `name`, read
 * as `spokenStates` reads them: words in a label, such as "external" in
 * "external website" or "link" in "a text link", never count, and speech
 * that also names another link or reads the text around the links gives
 * nothing.
 */
export const spokenLinkWords = (phrases, name) =>
  spokenStates(phrases, {
    name,
    otherNames: [...linkLabels, ...surroundingText],
    states: linkWords,
  });
