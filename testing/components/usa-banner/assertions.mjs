import { expectDisclosureOpen, openWithEnter } from "#support/disclosure.mjs";
import { tabTo } from "#support/focus.mjs";

export const before = "#before-banner";
export const after = "#after-banner";
export const example = (page) => page.locator("#banner-example");

/**
 * The copy each story and web component page shows, as its content files or
 * the element's own copy write it, and the language it is written in.
 */
export const copy = {
  default: {
    label: "Official website of the United States government",
    text: "An official website of the United States government",
    action: "Here’s how you know",
    headings: ["Official websites use .gov", "Secure .gov websites use HTTPS"],
    lock: "lock",
    language: "en",
  },
  "default-spanish": {
    label: "Un sitio oficial del Gobierno de Estados Unidos",
    text: "Un sitio oficial del Gobierno de Estados Unidos",
    action: "Así es como usted puede verificarlo",
    headings: [
      "Los sitios web oficiales usan .gov",
      "Los sitios web seguros .gov usan HTTPS",
    ],
    lock: "candado",
    language: "es",
  },
  mil: {
    label: "Official website of the United States government,",
    text: "An official website of the United States government",
    action: "Here’s how you know",
    headings: ["Official websites use .mil", "Secure .mil websites use HTTPS"],
    lock: "lock",
    language: "en",
  },
  "mil-spanish": {
    label: "Un sitio oficial del Gobierno de Estados Unidos,",
    text: "Un sitio oficial del Gobierno de Estados Unidos",
    action: "Así es como usted puede verificarlo",
    headings: [
      "Los sitios web oficiales usan .mil",
      "Los sitios web seguros .mil usan HTTPS",
    ],
    lock: "candado",
    language: "es",
  },
  // The element writes its English action with a straight apostrophe.
  "web-component": {
    label: "Official website of the United States government",
    text: "An official website of the United States government",
    action: "Here's how you know",
    headings: ["Official websites use .gov", "Secure .gov websites use HTTPS"],
    lock: "lock",
    language: "en",
  },
  "web-component-spanish": {
    label: "Un sitio oficial del Gobierno de Estados Unidos",
    text: "Un sitio oficial del Gobierno de Estados Unidos",
    action: "Así es como usted puede verificarlo",
    headings: [
      "Los sitios web oficiales usan .gov",
      "Los sitios web seguros .gov usan HTTPS",
    ],
    lock: "candado",
    language: "es",
  },
  "web-component-mil": {
    label: "Official website of the United States government",
    text: "An official website of the United States government",
    action: "Here's how you know",
    headings: ["Official websites use .mil", "Secure .mil websites use HTTPS"],
    lock: "lock",
    language: "en",
  },
};

/** The lock icon's accessible name, from its desc or its aria-label. */
export const lockName = "Locked padlock icon";

/**
 * The lock icon: the template's svg, or the web component's span, which
 * paints the lock as a mask.
 */
export const lockSelector = ".usa-banner__lock-image, .usa-banner__icon-lock";

/** The banner's lock icon. A page of two banners uses the first. */
export const lockIcon = (page) => example(page).locator(lockSelector).first();

/** The banner's button. A page of two banners uses the first. */
export const toggle = (page) =>
  example(page).locator(".usa-banner__button").first();

/**
 * The guidance the button shows and hides: the content that follows its
 * header. Found by its place, since the web component's button names an id
 * no element has.
 */
export const guidanceFor = (button) =>
  button.locator("xpath=ancestor::header[1]/following-sibling::div[1]");

/** Names the button's expanded state and its guidance's in a failure. */
const guidanceLabel = "Banner guidance state";

/**
 * The button reports `open` and its guidance is shown exactly when it is
 * open.
 */
export const expectGuidanceOpen = (button, open) =>
  expectDisclosureOpen(button, open, {
    label: guidanceLabel,
    target: guidanceFor(button),
  });

/** Tabs from the sentinel before the banner to its button. */
export async function tabToToggle(page) {
  const button = toggle(page);
  await tabTo(page, button, { from: before });
  return button;
}

/**
 * Tabs to the button, opens the guidance with Enter and waits for the
 * guidance's fonts.
 */
export function openWithKeyboard(page) {
  const button = toggle(page);
  return openWithEnter(page, button, {
    from: before,
    label: guidanceLabel,
    target: guidanceFor(button),
  });
}

/** The banner shows its tablet-and-up layout from 40em wide. */
export const isDesktopLayout = (page) =>
  page.evaluate(() => window.matchMedia("(min-width: 40em)").matches);

/**
 * The action text the button shows: its own label from tablet width up, and
 * below it the header action drawn under the full-width button, whose own
 * label is visually hidden.
 */
export const shownLabel = async (page) =>
  example(page)
    .locator(
      (await isDesktopLayout(page))
        ? ".usa-banner__button-text"
        : ".usa-banner__header-action",
    )
    .first();
