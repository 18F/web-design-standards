import {
  awaitsGroupInteraction,
  normalize,
  phrase,
  removePhrases,
  speechThroughLink,
  spokenRoleOfLink,
} from "#support/native/speech.mjs";
import { readToLink } from "#support/native/link-walk.mjs";
import { storyLinkLabels } from "#components/usa-identifier/identifier.mjs";

/**
 * Every link label on the pages the native tests open, normalized and
 * longest first, so "<Parent agency> logo" is never read as
 * "<Parent agency>" and "Probe link seven" never as a shorter label.
 */
const linkLabels = [
  ...storyLinkLabels,
  "Probe agency logo",
  "Probe parent",
  ...["one", "two", "three", "four", "five", "six", "seven"].map(
    (number) => `Probe link ${number}`,
  ),
]
  .map(normalize)
  .sort((first, second) => second.length - first.length);

/**
 * Fixture text around the identifier and the names of its sections and
 * landmark. None of them says "region", "navigation" or "list", but each is
 * removed before reading a role, so a renamed story could not supply one.
 */
const fixtureText = [
  "identifier test",
  "page content comes before the identifier",
  "before identifier",
  "after identifier",
  "reader probe",
  "probe links",
  "a probe website of the",
];

/** The words of `phrases` without any link label or fixture text. */
const roleWords = (phrases) =>
  removePhrases(normalize(phrases.join(" ")), [...linkLabels, ...fixtureText]);

/**
 * The speech of the cursor steps up to and including the first step that
 * reads the link `label`. Each step is the phrase log of exactly one screen
 * reader cursor action.
 */
export const speechUntilLink = (steps, label) =>
  speechThroughLink(steps, label, linkLabels);

/**
 * Whether speech calls the link `name` a link. The word "link" in a label
 * never counts, and speech that also names another link gives nothing.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenRoleOfLink(phrases, name, linkLabels);

/**
 * awaitsGroupInteraction's options for the identifier's pages: its link
 * labels, its fixture text and the region role as well as the landmark and
 * list.
 */
const reading = {
  labels: linkLabels,
  removed: fixtureText,
  roles: ["region", "navigation", "list"],
};

/**
 * VoiceOver stops as the cursor leaves a section: "end of Agency
 * description, region". Interacting there enters the section again at its
 * start, so the walk never reaches what follows it.
 */
const leavesGroup = (spoken) => /^end of\b/.test(normalize(spoken));

/**
 * VoiceOver can present a region, a landmark or a list as a group that the
 * cursor must enter. The last step announced one of those roles but read no
 * link, and was not the cursor leaving a group.
 */
export const awaitsInteraction = (steps) =>
  awaitsGroupInteraction(
    [(steps.at(-1) ?? []).filter((spoken) => !leavesGroup(spoken))],
    reading,
  );

/**
 * Screen reader cursor steps from a start point to a link: the text before
 * it, a region or landmark, a list and the link, with one step spare.
 */
export const linkSteps = 5;

/**
 * Screen reader cursor steps from a disclaimer link to the first required
 * link: the rest of the sentence, the ends of the description and masthead
 * regions, a landmark, a list and the link, with one step spare.
 */
export const requiredLinkSteps = 7;

/**
 * Moves `reader`'s cursor from where it is until a step reads the link
 * `label`, or `limit` steps pass, and enters a VoiceOver group once when
 * the cursor stops on one: readToLink from #support/native/link-walk.mjs,
 * given the identifier's labels and group check.
 */
export const readToIdentifierLink = (reader, label, limit) =>
  readToLink(reader, label, {
    labels: linkLabels,
    limit,
    awaits: awaitsInteraction,
  });

/**
 * Whether speech names the region `name` and speaks the region role, as
 * NVDA and VoiceOver do for a named section. The role word never comes from
 * the name, a link label or the fixture text.
 */
export function announcesRegion(phrases, name) {
  const words = normalize(phrases.join(" "));
  return (
    phrase(name).test(words) &&
    /\bregion\b/.test(removePhrases(roleWords(phrases), [name]))
  );
}

/**
 * A list role with its item count, as NVDA ("list with 7 items") and
 * VoiceOver ("list 7 items") speak it.
 */
const listOfSeven = /\blist (?:with )?7 items\b|\b7 items list\b/;

/**
 * Whether a stretch of speech announces a list of seven items. Link labels
 * and fixture text never supply the word "list" or the count.
 */
export const announcesListOfSeven = (phrases) =>
  listOfSeven.test(roleWords(phrases));
