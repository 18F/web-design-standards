import {
  awaitsGroupInteraction,
  normalize,
  phrase,
  removePhrases,
  speechThroughText,
  spokenLevelsOfHeading,
  spokenRoleOfLink,
} from "#support/native/speech.mjs";

/**
 * Every link label on the pages, longest first so "and another link" is
 * removed before "a link" and "probe link" before anything shorter.
 */
export const linkLabels = ["and another link", "probe link", "a link"];

/** Every heading on the pages, including the fixture's level 1 heading. */
const headings = [
  "emergency alert message",
  "short alert message",
  "site alert test",
  "probe heading",
];

/**
 * Text the native tests read to, beyond the headings and link labels: the
 * first words of the list message and the probe's paragraph and first item.
 * The messages without a heading start with the words of a heading.
 */
const messageText = [
  "the primary emergency message",
  "probe first item",
  "probe text",
];

/**
 * Fixture text around the examples. The sentinels, the level 1 heading and
 * the page text all contain the words "site alert", which are not a region
 * name there.
 */
const fixtureText = [
  "page content follows the site alert",
  "before site alerts",
  "after site alerts",
  "site alert test",
];

/**
 * The region names on the pages; the stories' trailing commas are not words.
 */
const regionNames = ["site alert", "reader probe"];

/**
 * The speech of the cursor steps up to and including the first step that
 * reads `text`, and that step alone as `step`. Each step is the phrase log of
 * exactly one screen reader cursor action.
 */
export const speechUntilText = (steps, text) =>
  speechThroughText(steps, text, { removed: fixtureText });

/**
 * VoiceOver can present a region or a list as a group that the cursor must
 * enter. The last step announced a region or a list role but read no heading,
 * message text or link. The engine looks for the labels before it removes
 * fixture text, so the fixture's level 1 heading, which is fixture text, is
 * left out of them.
 */
export function awaitsInteraction(steps) {
  return awaitsGroupInteraction(steps, {
    labels: [
      ...headings.filter((heading) => !fixtureText.includes(heading)),
      ...messageText,
      ...linkLabels,
    ],
    removed: [...fixtureText, ...regionNames],
    roles: ["region", "list"],
  });
}

/**
 * Whether speech names the region `name` and speaks the region role, as NVDA
 * ("Site alert region") and VoiceOver ("Site alert, region") do, without the
 * word "comma": most stories end the name in commas, and a screen reader that
 * read them aloud ("Site alert 6 comma region") would add them to the name.
 * The name never comes from the fixture text around the example.
 */
export function announcesRegion(phrases, name) {
  const words = removePhrases(normalize(phrases.join(" ")), fixtureText);
  return (
    phrase(name).test(words) &&
    /\bregion\b/.test(removePhrases(words, [name])) &&
    !/\bcommas?\b/.test(words)
  );
}

/**
 * The heading levels speech gives the heading `name`, read as
 * `spokenLevelsOfHeading` reads them: NVDA says "heading level 3" before the
 * text and VoiceOver after it. The word "heading" in a heading's text never
 * counts, and speech that also names another heading gives nothing.
 */
export const spokenHeadingLevels = (phrases, name) =>
  spokenLevelsOfHeading(phrases, name, headings);

/**
 * Whether speech calls the link `name` a link, read as `spokenStates` reads
 * it: the word "link" in a label never counts, and speech that also names
 * another link gives nothing.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenRoleOfLink(phrases, name, linkLabels);
