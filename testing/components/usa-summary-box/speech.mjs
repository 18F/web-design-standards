import { readToLink } from "#support/native/link-walk.mjs";
import {
  awaitsGroupInteraction,
  normalize,
  speaksName,
  speechThroughLink,
  spokenLevelsOfHeading,
  spokenRoleOfLink,
  spokenStates,
} from "#support/native/speech.mjs";
import { labels } from "#components/usa-summary-box/summary-box.mjs";

/** The probe page's link labels. */
export const probeLabels = [
  "Probe first link",
  "Probe second link",
  "Probe third link",
  "Probe last link",
];

/**
 * Every link label the native tests leave on the pages, normalized and
 * longest first, so a label is never read inside a longer one.
 */
export const linkLabels = [...labels, ...probeLabels]
  .map(normalize)
  .sort((first, second) => second.length - first.length);

/** The fixture page's heading and the names of the regions and their headings. */
const headingNames = ["Summary box test", "Key information", "Reader probe"];

/**
 * Fixture text around the examples and the heading names, removed before
 * looking for a group's role word.
 */
const groupText = [
  ...headingNames,
  "Before summary boxes",
  "After summary boxes",
];

/**
 * The speech of the cursor steps up to and including the first step that
 * reads the link `label`. Each step is the phrase log of exactly one screen
 * reader cursor action.
 */
export const speechUntilLink = (steps, label) =>
  speechThroughLink(steps, label, linkLabels);

/**
 * VoiceOver can present a region or a list as a group that the cursor must
 * enter. The last step announced a region or a list role but read no link.
 */
export const awaitsInteraction = (steps) =>
  awaitsGroupInteraction(steps, {
    labels: linkLabels,
    removed: groupText,
    roles: ["region", "list"],
  });

/**
 * Screen reader cursor steps from the before-control to the first link: the
 * region, its heading, the list, the item's bullet, the text before the link
 * and the link, with one step spare.
 */
const maximumSteps = 7;
/** VoiceOver can present the region and then the list as groups to enter. */
const maximumInteractions = 2;

/**
 * Moves `reader`'s cursor from where it is until a step reads the link
 * `label`, or `maximumSteps` pass, entering a VoiceOver group at most
 * `maximumInteractions` times when the cursor stops on one, as readToLink
 * does.
 */
export const readToSummaryBoxLink = (reader, label) =>
  readToLink(reader, label, {
    labels: linkLabels,
    limit: maximumSteps,
    awaits: awaitsInteraction,
    interactions: maximumInteractions,
  });

/**
 * Whether speech calls the link `name` a link: the word "link" in a label
 * never counts, and speech that also names another link gives nothing.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenRoleOfLink(phrases, name, linkLabels);

/**
 * Whether speech names the region `name` and speaks the region role, as NVDA
 * ("Key information region") and VoiceOver ("Key information, region") do.
 * The role word never comes from the name, and speech that also names
 * another region or heading gives nothing.
 */
export const announcesRegion = (phrases, name) =>
  speaksName(phrases, name) &&
  spokenStates(phrases, {
    name,
    otherNames: headingNames,
    states: [["region", /\bregion\b/]],
  }).length === 1;

/**
 * The heading levels speech gives the heading `name`, read as
 * `spokenLevelsOfHeading` reads them: NVDA says "Key information, heading
 * level 3" and VoiceOver "heading level 3, Key information". The level never
 * comes from the name, and speech that also names another heading gives
 * nothing.
 */
export const spokenHeadingLevels = (phrases, name) =>
  spokenLevelsOfHeading(phrases, name, headingNames);
