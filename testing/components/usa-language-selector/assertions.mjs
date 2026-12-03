import {
  controlledBy,
  expectDisclosureOpen,
  openWithEnter,
} from "#support/disclosure.mjs";
import { tabTo } from "#support/focus.mjs";

/**
 * The languages every list story offers, in order: the native name in bold,
 * then an English name in parentheses. English has no English name.
 */
export const languages = [
  { native: "العربية", english: "(Arabic)", lang: "ar" },
  { native: "简体字", english: "(Chinese - Simplified)", lang: "zh" },
  { native: "English", english: "", lang: "en" },
  { native: "Español", english: "(Spanish)", lang: "es" },
  { native: "Français", english: "(French)", lang: "fr" },
  { native: "Italiano", english: "(Italian)", lang: "it" },
  { native: "Pусский", english: "(Russian)", lang: "ru" },
];

export const moreLabel = "Selected content in additional languages";

/** Each link's visible text, as its accessible name reads. */
export const linkNames = [
  ...languages.map(({ native, english }) =>
    english ? `${native} ${english}` : native,
  ),
  moreLabel,
];

/** The list stories. The default story is one button with no list. */
export const listVariants = ["three-or-more", "unstyled", "in-header"];

/** The in-header example shows its mobile copy below 1024px. */
export { mobileViewport } from "#components/usa-header/header.mjs";

export const before = "#before-language-selector";
export const after = "#after-language-selector";
export const example = (page) => page.locator("#language-selector-example");

/**
 * The button a user sees: Languages, or Español in the default story. The
 * in-header example renders a mobile and a desktop copy and CSS shows one of
 * them for the viewport width.
 */
export const toggle = (page) =>
  page.locator(".usa-language-container button").filter({ visible: true });

export const linksFor = async (button) =>
  (await controlledBy(button)).locator("a");

/** Names the button's expanded state and its list's in a failure. */
const listLabel = "Language list state";

/** The button reports `open` and its list is shown exactly when it is open. */
export const expectListOpen = (button, open) =>
  expectDisclosureOpen(button, open, { label: listLabel });

/** Tabs from the sentinel before the example to the visible button. */
export async function tabToToggle(page) {
  const button = toggle(page);
  await tabTo(page, button, { from: before });
  return button;
}

/**
 * Tabs to the visible button, opens its list with Enter and waits for the
 * list's fonts.
 */
export const openWithKeyboard = (page) =>
  openWithEnter(page, toggle(page), { from: before, label: listLabel });

/**
 * Counts clicks that reach each link in `window.linkClicks`, without
 * preventing them, and lists each click in `window.linkClickEvents` with the
 * link's index and whether the browser dispatched it.
 */
export async function countLinkClicks(links) {
  await links.evaluateAll((elements) => {
    window.linkClicks = elements.map(() => 0);
    window.linkClickEvents = [];
    elements.forEach((link, index) =>
      link.addEventListener("click", (event) => {
        window.linkClicks[index] += 1;
        window.linkClickEvents.push({ index, trusted: event.isTrusted });
      }),
    );
  });
}
