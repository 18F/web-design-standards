import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";

// Below the 1024px $theme-header-min-width the header shows the menu button
// and the slide-in navigation panel.
export const mobileViewport = { width: 800, height: 900 };

// The labels each story renders, in document order.
const withSimpleLink = ["<Current section>", "<Section>", "<Simple link>"];
const secondaryLinks = ["Secondary link", "Another secondary link"];
export const layouts = {
  default: { primary: withSimpleLink, secondary: [], submenuLinks: [4, 3] },
  megamenu: {
    primary: withSimpleLink,
    secondary: [],
    submenuLinks: [12, 12],
  },
  extended: {
    primary: withSimpleLink,
    secondary: secondaryLinks,
    submenuLinks: [4, 3],
  },
  "extended-megamenu": {
    primary: ["<Current section>", "<Section>"],
    secondary: secondaryLinks,
    submenuLinks: [12, 12],
  },
};

export const menuButton = (page) => page.locator(".usa-menu-btn");
export const closeButton = (page) => page.locator(".usa-nav__close");
export const navPanel = (page) => page.locator(".usa-nav");
const submenuButtons = (page) =>
  page.locator(".usa-nav__primary > li > button");
export const submenuButton = (page, index) => submenuButtons(page).nth(index);
// Every story has two submenus. Loops take the buttons from here so a
// selector that matched nothing could not pass vacuously.
export async function allSubmenuButtons(page) {
  const buttons = await submenuButtons(page).all();
  expect(buttons.length, "Submenu buttons").toBe(2);
  return buttons;
}
export const submenuFor = async (page, button) =>
  page.locator(`#${await button.getAttribute("aria-controls")}`);

// The most Tab presses any story needs to cross the header.
export const headerTabLimit = 30;

// Every link, button and field a user can reach in the header in its
// current layout, in document order.
export const visibleControls = (page) =>
  page.locator(".usa-header").locator("a, button, input").filter({
    visible: true,
  });

// Tabs from the fixture's button before the header until `target` has focus.
export const tabFromStart = (page, target) =>
  tabTo(page, target, { from: "#before-header", limit: headerTabLimit });

// The visible label of a control: text for links and buttons, the rendered
// image's alt when the control shows only an icon.
export const visibleLabel = (locator) =>
  locator.evaluate((element) => {
    const text = element.innerText.trim().replace(/\s+/g, " ");
    if (text) return text;
    return element.querySelector("img")?.alt.trim() ?? "";
  });

export const currentItem = (page) =>
  page.locator(".usa-nav__primary > li > .usa-current");

// Focus checks take the controls in groups, so a defect in one group does
// not hide the evidence for the others.
export const siteControls =
  ".usa-logo a, .usa-nav__secondary-links a, .usa-search button";
export const searchInput = ".usa-search input";
export const submenuLinks = ".usa-nav__submenu a";
export const closeControl = ".usa-nav__close";
export const panelControls = `:not(${searchInput}, ${closeControl})`;
// In the panel the secondary links stack with no gap between them, and forced
// colors paint the next link over the focus ring of the one above.
export const stackedSecondaryLinks =
  ".usa-nav__secondary-links > li:not(:last-child) > a";
export const forcedPanelControls = `:not(${searchInput}, ${closeControl}, ${stackedSecondaryLinks})`;
