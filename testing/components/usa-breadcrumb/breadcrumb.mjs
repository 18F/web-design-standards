import { expect } from "vitest";
import {
  activeMatches,
  expectTabThroughLinks,
  focusedDescription,
  focusedIndex,
} from "#support/focus.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { unfocusedShot } from "#support/pixels.mjs";

export const links = ".usa-breadcrumb a";
export const items = ".usa-breadcrumb__list-item";

/**
 * The item before the current page. Below 480px wide it is the one crumb the
 * collapsed trail shows, as a link with a back arrow.
 */
const parentItem = ".usa-breadcrumb__list-item:nth-last-child(2)";
export const parentLink = `${parentItem} a`;
export const currentItem = ".usa-breadcrumb__list-item:last-child";

/**
 * The widths the trail is checked at. From 480px wide the whole trail shows
 * on one or more lines; below it only the parent link shows. 480px is the
 * narrowest full trail, and 320px is reflow's width.
 */
export const fullViewport = desktopContext.viewport;
export const wrapViewport = { width: 480, height: 800 };

/**
 * The link labels of each variant and integration in document order, and the
 * text of the last item, the current page. The stories share their data; the
 * metadata template has its own last item.
 */
const storyLinks = [
  "Home",
  "Federal Contracting",
  "Contracting assistance programs",
];
const storyTrail = {
  links: storyLinks,
  current:
    "Economically disadvantaged women-owned small business federal contracting program",
};
export const trails = {
  default: storyTrail,
  truncate: storyTrail,
  metadata: {
    links: storyLinks,
    current: "Women-owned small business federal contracting program",
  },
};

/** The landmark name each story's data or the metadata template gives. */
export const landmarkNames = {
  default: "Breadcrumbs,,",
  truncate: "Breadcrumbs,,,",
  metadata: "Breadcrumbs",
};

// The position of the focused element among the breadcrumb's links, or -1
// when focus is elsewhere.
export const focusedLinkIndex = (page) => focusedIndex(page, links);

/**
 * Focuses the sentinel before the breadcrumb, then presses Tab once per link
 * in `variant`, expecting each press to land on the next link in document
 * order. `visit(index, before)` runs on each link, where `before` is an
 * unfocusedShot taken before that press when `unfocusedShots` is on.
 * `options` pass to `expectTabThroughLinks`, such as `unfocusedShots`.
 */
export const walkLinks = (page, variant, visit, options = {}) =>
  expectTabThroughLinks(page, trails[variant].links, {
    name: "breadcrumb",
    selector: links,
    visit,
    ...options,
  });

/**
 * Focuses the sentinel before the breadcrumb and presses Tab until focus
 * reaches the sentinel after it, expecting each press to land on a link
 * later in document order than the one before. `visit(index, before)` runs
 * on each link Tab lands on, where `before` is an unfocusedShot taken before
 * that press when `unfocusedShots` is on. Returns the positions of the links
 * reached. Unlike walkLinks it accepts a trail that leaves hidden crumbs out
 * of the Tab order.
 */
export async function tabThroughTrail(
  page,
  visit = async () => {},
  { unfocusedShots = true } = {},
) {
  const count = await page.locator(links).count();
  await page.locator("#before-breadcrumb").focus();
  const reached = [];
  for (let press = 0; press <= count; press += 1) {
    const before = unfocusedShots ? await unfocusedShot(page) : undefined;
    await page.keyboard.press("Tab");
    if (await activeMatches(page, "#after-breadcrumb")) return reached;
    const index = await focusedLinkIndex(page);
    expect(
      index,
      `Tab ${press + 1} must reach a link after the one before it or the sentinel after, not ${await focusedDescription(page)}`,
    ).toBeGreaterThan(reached.at(-1) ?? -1);
    reached.push(index);
    await visit(index, before);
  }
  throw new Error(`Tab must leave the breadcrumb within ${count + 1} presses`);
}

// The CSS that hides the separator after item `index` alone, so a
// neighbor's separator in the screenshot margin does not count.
export const hideSeparatorAfter = (index) =>
  `.usa-breadcrumb__list-item:nth-child(${index + 1})::after { visibility: hidden !important; }`;

// The CSS that hides the collapsed trail's back arrow.
export const hideBackArrow =
  ".usa-breadcrumb__link::before { visibility: hidden !important; }";
