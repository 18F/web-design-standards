import { expectTabThroughLinks } from "#support/focus.mjs";
import { narrowViewport } from "#support/layout.mjs";

export const links = ".usa-site-alert a";
export const alertBody = ".usa-site-alert .usa-alert__body";
/**
 * Every block of text in the alert body: the heading, the paragraph and each
 * list item.
 */
export const textBlocks =
  ".usa-site-alert :is(.usa-alert__heading, .usa-alert__text, li)";

/**
 * The desktop layout and the 320px layout the visual and reading order checks
 * run in.
 */
export const viewports = [{ width: 1280, height: 900 }, narrowViewport];

const shortText =
  "Additional context and followup information including a link.";
const noHeadingText = `Short alert message. ${shortText}`;

/**
 * What each variant renders, from the story data: the region name, the
 * heading or null, the status icon (`info`, `emergency` or null), the link
 * labels and the text of each block in document order.
 */
export const alerts = {
  default: {
    name: "Site alert",
    heading: "Short alert message",
    icon: null,
    links: ["a link"],
    blocks: ["Short alert message", shortText],
  },
  info: {
    name: "Site alert,",
    heading: "Short alert message",
    icon: "info",
    links: ["a link"],
    blocks: ["Short alert message", shortText],
  },
  emergency: {
    name: "Site alert,,",
    heading: "Emergency alert message",
    icon: "emergency",
    links: ["a link"],
    blocks: ["Emergency alert message", shortText],
  },
  "emergency-list": {
    name: "Site alert,,,",
    heading: "Emergency alert message",
    icon: "emergency",
    links: ["a link", "and another link"],
    blocks: [
      "Emergency alert message",
      "The primary emergency message and a link for supporting context.",
      "Another message, and another link.",
      "A final emergency message.",
    ],
  },
  "emergency-no-header": {
    name: "Site alert,,,,",
    heading: null,
    icon: "emergency",
    links: ["a link"],
    blocks: [noHeadingText],
  },
  "emergency-no-icon": {
    name: "Site alert,,,,,",
    heading: null,
    icon: null,
    links: ["a link"],
    blocks: [noHeadingText],
  },
  "emergency-slim": {
    name: "Site alert,,,,,,",
    heading: null,
    icon: "emergency",
    links: ["a link"],
    blocks: [noHeadingText],
  },
};

/**
 * Focuses the sentinel before the site alert, then presses Tab once per link
 * in `variant`, failing unless each press lands on the next link in document
 * order. `visit(index, before)` runs on each link, where `before` is an
 * unfocusedShot taken before that press when `unfocusedShots` is on.
 * `options` pass to `expectTabThroughLinks`, such as `unfocusedShots`, `key`
 * and `leave`: Shift+Tab walks back from the sentinel after the site alert,
 * and `leave` expects one more press to leave the site alert.
 */
export const walkLinks = (page, variant, visit, options = {}) =>
  expectTabThroughLinks(page, alerts[variant].links, {
    name: "site-alert",
    selector: links,
    visit,
    ...options,
  });
