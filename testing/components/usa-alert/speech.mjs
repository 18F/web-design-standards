import {
  awaitsGroupInteraction,
  normalize,
  phrase,
  speaksName,
  spokenLevelsOfHeading,
  spokenRoleOfLink,
} from "#support/native/speech.mjs";

/**
 * Every link label the native tests read on the pages. A spoken link role
 * is attributed to one of them only when no other is named.
 */
export const linkLabels = ["consectetur adipiscing", "probe link"];
/**
 * Every heading on the pages: the fixture's own and the ones the native
 * tests read. A spoken heading level is attributed to one of them only when
 * no other is named.
 */
const headingNames = [
  "alert test",
  "error status",
  "check your information",
  "information saved",
  "probe heading",
  "probe alert heading",
];
/**
 * Fixture and probe text that contains the word "alert" or "alerts", which
 * is not the alert role.
 */
const fixtureText = [
  "alert test",
  "before alerts",
  "after alerts",
  "show probe alert",
  "probe alert text",
  "show probe heading alert",
  "probe alert heading",
  "probe alert body",
];

/**
 * VoiceOver can present an element with the alert role as a group that the
 * cursor must enter. The last step announced the alert role but read none
 * of `texts`, the heading and text inside the alert.
 */
export function awaitsInteraction(steps, texts) {
  return awaitsGroupInteraction(steps, {
    labels: texts,
    removed: fixtureText,
    roles: ["alert"],
  });
}

/**
 * The heading levels speech gives the heading `name`, read as
 * `spokenLevelsOfHeading` reads them: nothing unless the speech names the
 * heading, and nothing when it also names another of the pages' headings.
 */
export const spokenHeadingLevels = (phrases, name) =>
  spokenLevelsOfHeading(phrases, name, headingNames);

/**
 * Whether speech reads each of `parts` as whole words, each after the one
 * before it.
 */
export function readsInOrder(phrases, parts) {
  let words = normalize(phrases.join(" "));
  for (const part of parts) {
    const match = phrase(part).exec(words);
    if (!match) return false;
    words = words.slice(match.index + match[0].length);
  }
  return true;
}

/**
 * Whether speech calls the link `name` a link, read as `spokenStates` reads
 * it: the word "link" in a label never counts, and speech that also names
 * another link gives nothing.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenRoleOfLink(phrases, name, linkLabels);

/**
 * Whether speech announces a message by its heading `title` and its `text`,
 * each as whole words, in either order: NVDA and VoiceOver read a live
 * region's new content as it is added, and either may split it into several
 * phrases.
 */
export const announcesMessage = (phrases, { title, text }) =>
  speaksName(phrases, title) && speaksName(phrases, text);
