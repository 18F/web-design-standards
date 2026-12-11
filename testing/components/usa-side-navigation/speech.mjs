import { readToLink, tabToLink } from "#support/native/link-walk.mjs";
import {
  announcesNavigationLandmark,
  awaitsGroupInteraction,
  speechThroughLink,
  spokenCurrentStateOf,
  spokenRoleOfLink,
} from "#support/native/speech.mjs";

/**
 * The label the native tests give the stories' "Current page" link, whose
 * words are also the current state NVDA and VoiceOver speak. Renamed, a
 * spoken "current page" can only be the state.
 */
export const currentPageLabel = "Section overview";

/**
 * Every link label the native tests leave on the pages, longest first so
 * "Probe child link" and "Grandchild link" are never read as "Child link".
 */
const linkLabels = [
  "probe current link",
  "probe child link",
  "probe first link",
  "probe last link",
  "section overview",
  "grandchild link",
  "parent link",
  "child link",
];
/**
 * Fixture text around the examples. The heading and sentinels contain the
 * word "navigation" or "navigations", which is not the landmark role.
 */
const fixtureText = [
  "side navigation test",
  "before side navigations",
  "after side navigations",
];

/**
 * The speech of the cursor steps up to and including the first step that
 * reads the link `label`, read with these pages' link labels. Each step is
 * the phrase log of exactly one screen reader cursor action.
 */
export const speechUntilLink = (steps, label) =>
  speechThroughLink(steps, label, linkLabels);

/**
 * VoiceOver can present a landmark or a list as a group that the cursor must
 * enter. The last step announced a landmark or a list role but read none of
 * these pages' link labels. The fixture text and the landmark names, which
 * may contain a role word, are removed first.
 */
export const awaitsInteraction = (steps) =>
  awaitsGroupInteraction(steps, {
    labels: linkLabels,
    removed: [...fixtureText, "side navigation", "reader probe"],
  });

/**
 * Screen reader cursor steps from a start point to the next link: a
 * landmark, a list and the link, with one step spare.
 */
const maximumSteps = 4;

/**
 * Presses Tab from the before-control until `reader` focuses navigation link
 * `index`, labelled `label`, and returns the last press's speech, as
 * tabToLink does.
 */
export const tabToSidenavLink = (reader, index, label) =>
  tabToLink(reader, index, label, { selector: "nav a" });

/**
 * Moves `reader`'s cursor from where it is until a step reads the navigation
 * link `label`, or `maximumSteps` pass, entering a VoiceOver group once when
 * the cursor stops on one, as readToLink does.
 */
export const readToSidenavLink = (reader, label) =>
  readToLink(reader, label, {
    labels: linkLabels,
    limit: maximumSteps,
    awaits: awaitsInteraction,
  });

/**
 * Whether speech names the landmark `name` and speaks the navigation role,
 * as NVDA ("navigation landmark") and VoiceOver ("navigation") do. The role
 * word never comes from the name or the fixture text, and the name never
 * comes from the fixture text.
 */
export const announcesLandmark = (phrases, name) =>
  announcesNavigationLandmark(phrases, name, fixtureText);

/**
 * Whether speech calls the link `name` a link: the word "link" in a label
 * never counts, and speech that also names another of these pages' link
 * labels gives nothing.
 */
export const spokenLinkRole = (phrases, name) =>
  spokenRoleOfLink(phrases, name, linkLabels);

/**
 * The current state speech gives the link `name`: NVDA and VoiceOver say
 * "current page" for aria-current="page" and "current" for other values.
 */
export const spokenCurrentState = (phrases, name) =>
  spokenCurrentStateOf(phrases, name, linkLabels);
