import { expect } from "vitest";
import { focusedDescription } from "#support/focus.mjs";
import { unfocusedShot } from "#support/pixels.mjs";

// Below HIDE_MAX_WIDTH, 480px, packages/usa-footer/src/index.js turns each
// big footer section heading into a button that shows or hides its links.
export const mobileBreakpoint = 480;

// From the mobile-lg breakpoint, 480px, to about 600px the default and big
// footers' contact column is too narrow for the phone and email links side by
// side, so they wrap onto two lines.
export const contactViewport = { width: mobileBreakpoint, height: 900 };

// Every link, button and field in the footer, in document order. Links in a
// collapsed section stay in the list, hidden, so a control's position is the
// same at every width.
export const controls = ".usa-footer :is(a, button, input)";
export const socialLinks = ".usa-social-link";
export const contactLinks =
  '.usa-footer :is([href^="tel:"], [href^="mailto:"])';
export const signupField = ".usa-sign-up input";
export const signupButton = ".usa-sign-up button";
export const sectionButtons = (page) =>
  page.locator(".usa-footer__primary-link--button");

/**
 * On a big footer, waits for its script to turn the section headings into
 * buttons below the breakpoint, or back at or above it: the media query
 * change that triggers it fires after the layout width changes.
 */
export async function expectSectionsMatchWidth(page) {
  const big = await page.locator(".usa-footer--big").count();
  const width = await page.evaluate(() => window.innerWidth);
  await expect
    .poll(() => sectionButtons(page).count(), {
      message: `Section buttons at ${width}px`,
    })
    .toBe(big && width < mobileBreakpoint ? 4 : 0);
}

/** Sets the viewport, then waits for the big footer's script to follow. */
export async function resizeFooter(page, viewport) {
  await page.setViewportSize(viewport);
  await expectSectionsMatchWidth(page);
}

/** Closes every open section of a big footer below the breakpoint. */
export async function closeSections(page) {
  for (const button of await sectionButtons(page).all())
    if ((await button.getAttribute("aria-expanded")) === "true")
      await button.click();
}

// The labels each story renders, in document order. The stories repeat
// labels, so a control is identified by its position, never its text.
const primaryLinks = Array.from({ length: 4 }, () => "<Primary link>");
const social = ["Facebook", "Twitter", "YouTube", "Instagram", "RSS"];
const contacts = ["<(800) 555-GOVT>", "<info@agency.gov>"];
const secondary = "<Secondary link>";
export const longLabels = [
  "<Secondary link that's a bit longer than most of the others>",
  "<Secondary link that's pretty long>",
];
const sections = [
  [secondary, secondary, longLabels[0], secondary],
  [secondary, longLabels[1], secondary, secondary],
  [secondary, secondary, secondary, secondary],
  [secondary, secondary, secondary, secondary],
];
const stop = (kind) => (label) => ({ kind, label });
const returnStop = { kind: "return", label: "Return to top" };
const secondaryStops = [
  ...social.map(stop("social")),
  ...contacts.map(stop("contact")),
];
const bigStops = (collapsed) => [
  returnStop,
  ...sections.flatMap((links) => [
    ...(collapsed ? [{ kind: "topic", label: "<Topic>" }] : []),
    ...links.map(stop("secondary")),
  ]),
  { kind: "field", label: "Your email address" },
  { kind: "submit", label: "Sign up" },
  ...secondaryStops,
];

/**
 * The controls Tab reaches in `variant`, in order, each with its kind and
 * visible label. `collapsed` gives the mobile big footer, where each section
 * is a button that Tab reaches before its links.
 */
export function tabStops(variant, { collapsed = false } = {}) {
  if (variant === "big" || variant === "signup") return bigStops(collapsed);
  const primary = [returnStop, ...primaryLinks.map(stop("primary"))];
  if (variant === "slim") return [...primary, ...contacts.map(stop("contact"))];
  return [...primary, ...secondaryStops];
}

/** The landmark name each story's data gives the footer navigation. */
export const landmarkNames = {
  default: "Footer navigation",
  big: "Footer navigation,,",
  slim: "Footer navigation,",
};

// The position of the focused element among the footer's controls, or -1
// when focus is elsewhere.
export const focusedControlIndex = (page) =>
  page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].indexOf(document.activeElement),
    controls,
  );

/**
 * A section button is expanded, or collapsed, and its list is shown, or
 * hidden, to match.
 */
export async function expectSectionState(page, button, expanded) {
  const label = (await button.innerText()).trim();
  expect(
    await button.getAttribute("aria-expanded"),
    `The "${label}" button's aria-expanded`,
  ).toBe(String(expanded));
  const list = page.locator(`#${await button.getAttribute("aria-controls")}`);
  expect(await list.count(), `The list the "${label}" button controls`).toBe(1);
  expect(
    await list.isVisible(),
    `The "${label}" list must be ${expanded ? "shown" : "hidden"}`,
  ).toBe(expanded);
}

/**
 * Focuses the sentinel before the footer, then presses Tab once per control
 * in `variant`, expecting each press to land on the next control in
 * document order. With `collapsed`, Enter opens each section button as Tab
 * reaches it, so its links come next. `visit(index, stop, before)` runs on
 * each control, where `before` is an unfocusedShot of the page as it stands
 * when `unfocusedShots` is on.
 */
export async function walkFooter(
  page,
  variant,
  visit = async () => {},
  { collapsed = false, unfocusedShots = false } = {},
) {
  await page.locator("#before-footer").focus();
  for (const [index, current] of tabStops(variant, { collapsed }).entries()) {
    await page.keyboard.press("Tab");
    expect(
      await focusedControlIndex(page),
      `Tab ${index + 1} must reach ${current.kind} "${current.label}", not ${await focusedDescription(page)}`,
    ).toBe(index);
    if (current.kind === "topic") {
      await page.keyboard.press("Enter");
      await expectSectionState(page, page.locator(":focus"), true);
    }
    const before = unfocusedShots ? await unfocusedShot(page) : undefined;
    await visit(index, current, before);
  }
}

/**
 * The footer's text blocks: links, headings, paragraphs, labels and buttons
 * holding no other control, apart from the social icon links and the links
 * of a collapsed section, which are hidden.
 */
export const textBlocks =
  '.usa-footer :is(a, h3, h4, p, label, button):not(:has(a, button)):not(.usa-social-link, [aria-expanded="false"] + ul a)';
