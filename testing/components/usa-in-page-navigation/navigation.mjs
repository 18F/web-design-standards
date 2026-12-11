import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";
import { settleScroll } from "#support/isolation.mjs";
import { normalizeSpace } from "#support/text.mjs";

const defaultLabels = [
  "Lorem ipsum dolor",
  "Consectetuer adipiscing elit",
  "Nullam sit amet enim",
  "Vivamus pharetra posuere sapien",
  "Suspendisse id velit",
  "Orci magna rhoncus neque",
  "Aliquam erat volutpat: velit vitae ligula volutpat",
  "Vitae ligula",
];

// The link text the script builds for each page, in document order: the text
// of each shown h2 and h3 in the content region, or of every heading level in
// the custom header selector story.
export const linkLabels = {
  default: defaultLabels,
  "custom-content-selector": ["Heading inside of custom selector"],
  "custom-header-selector": [
    "H1 heading",
    "H2 heading",
    "H3 heading",
    "H4 heading",
    "H5 heading",
    "H6 heading",
  ],
  "hidden-headers": [
    "This heading is visible",
    "This heading is visible",
    "This heading is hidden with opacity:0",
  ],
  "minimum-headers": ["Heading level 2"],
  "nested-headers": [
    "H2 heading",
    "Card heading",
    "Card heading",
    "H3 heading",
    "Summary box heading",
    "H2 heading",
  ],
  "sticky-header": defaultLabels,
};

export const aside = (page) => page.locator(".usa-in-page-nav");
export const titleHeading = (page) => page.locator(".usa-in-page-nav__heading");
export const navLinks = (page) => page.locator(".usa-in-page-nav__link");
export const currentLink = (page) =>
  page.locator(".usa-in-page-nav__link.usa-current");

// The heading a link jumps to: the parent of the anchor the script inserted
// at the start of that heading.
export async function sectionFor(link) {
  const id = (await link.getAttribute("href")).slice(1);
  return link.page().locator(`[id="${id}"]`).locator("xpath=..");
}

// The most Tab presses any page needs from the button before the navigation
// to its last link: the title and eight links.
const navigationTabLimit = 12;

// Tabs from the fixture's button before the navigation until `target` has
// focus.
export const tabFromStart = (page, target) =>
  tabTo(page, target, {
    from: "#before-in-page-navigation",
    limit: navigationTabLimit,
  });

// Tabs to link `index`, presses Enter and waits for the scroll to end.
// Returns the link and the heading it jumps to.
export async function jumpWithEnter(page, index) {
  const link = navLinks(page).nth(index);
  await tabFromStart(page, link);
  await page.keyboard.press("Enter");
  await settleScroll(page);
  return { link, section: await sectionFor(link) };
}

// Expects the link styled as current to settle on the one labeled `label`.
export async function expectCurrentLink(page, label) {
  await expect
    .poll(async () =>
      (await currentLink(page).count()) === 1
        ? normalizeSpace(await currentLink(page).innerText())
        : `${await currentLink(page).count()} current links`,
    )
    .toBe(label);
}
