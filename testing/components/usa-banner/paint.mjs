import {
  expectEachTextContrast,
  expectFocusPaintedOnFocused,
  expectPaintContrast,
  expectTextContrast,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { imagesSettled } from "#support/isolation.mjs";
import { unfocusedShot } from "#support/pixels.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  example,
  guidanceFor,
  isDesktopLayout,
  lockIcon,
  lockSelector,
  openWithKeyboard,
  shownLabel,
  tabToToggle,
  toggle,
} from "#components/usa-banner/assertions.mjs";

// From tablet width up the button draws its chevron as ::after. Below it the
// closed header action draws the chevron, and the open button draws its close
// icon as ::after over a ::before square.
const hideButtonIcon =
  ".usa-banner__button::after { visibility: hidden !important; }";
const hideActionIcon =
  ".usa-banner__header-action::after { visibility: hidden !important; }";
const hideLock = `${lockSelector} { visibility: hidden !important; }`;

/**
 * The banner's 16px chevron is a thin stroke that changes about 23 pixels
 * when hidden, near the 20 a larger icon is held to, so it must change at
 * least half that.
 */
const chevron = { glyph: true, minimumPixels: 12 };

/** The header's own line of text, which the button sits beside or over. */
export const headerText = (page) =>
  example(page).locator(".usa-banner__header-text").first();

/** The open guidance's two paragraphs. */
export const guidanceText = (page) =>
  guidanceFor(toggle(page)).locator(".usa-banner__guidance p");

/**
 * The chevron the closed banner shows: the button's own from tablet width
 * up, the header action's below it.
 */
export async function expectChevronContrast(page) {
  if (await isDesktopLayout(page))
    await expectPaintContrast(
      page,
      toggle(page),
      hideButtonIcon,
      "Chevron",
      chevron,
    );
  else
    await expectPaintContrast(
      page,
      example(page).locator(".usa-banner__header-action"),
      hideActionIcon,
      "Chevron",
      chevron,
    );
}

/**
 * The icon the open button shows: the upward chevron from tablet width up,
 * the close icon against its square below it. The browser fetches either
 * only once the button opens, so the check waits for it first.
 */
export async function expectOpenIconContrast(page) {
  await imagesSettled(toggle(page));
  if (await isDesktopLayout(page))
    await expectPaintContrast(
      page,
      toggle(page),
      hideButtonIcon,
      "Chevron",
      chevron,
    );
  else
    await expectPaintContrast(page, toggle(page), hideButtonIcon, "Close icon");
}

/**
 * The lock icon in the open guidance. The Twig banner draws it as an inline
 * svg; the web component masks it with a data: image, which the browser loads
 * only once the guidance opens, so the check waits for it first.
 */
export async function expectLockContrast(page) {
  await imagesSettled(lockIcon(page));
  await expectPaintContrast(page, lockIcon(page), hideLock, "Lock icon");
}

/**
 * Scenario: under forced colors, check that the browser substitutes system
 * colors, then read the closed banner.
 * Expected: the header text and the shown action text stay at least 4.5:1,
 * the action text keeps its underline and the chevron keeps 3:1 against the
 * banner.
 */
export async function expectForcedColorsKeepClosedBanner(page) {
  await expectForcedColorsApplied(page);
  await expectTextContrast(headerText(page), { state: "forced colors" });
  const label = await shownLabel(page);
  await expectTextContrast(label, { state: "forced colors" });
  await expectUnderlinePainted(
    page,
    label,
    `${normalizeSpace(await label.innerText())} under forced colors`,
  );
  await expectChevronContrast(page);
}

/**
 * Scenario: under forced colors, check that the browser substitutes system
 * colors, then Tab to the closed banner's button.
 * Expected: focus paints a ring on the button.
 */
export async function expectForcedColorsKeepClosedFocus(page) {
  await expectForcedColorsApplied(page);
  const before = await unfocusedShot(page);
  await tabToToggle(page);
  await expectFocusPaintedOnFocused(page, before);
}

/**
 * Scenario: under forced colors, check that the browser substitutes system
 * colors, then open the guidance with the keyboard.
 * Expected: the guidance text stays at least 4.5:1, and the open button's
 * icon and the lock icon keep 3:1 against what is behind them.
 */
export async function expectForcedColorsKeepOpenBanner(page) {
  await expectForcedColorsApplied(page);
  await openWithKeyboard(page);
  await expectEachTextContrast(guidanceText(page), {
    state: "forced colors",
    minimumCount: 2,
  });
  await expectOpenIconContrast(page);
  await expectLockContrast(page);
}
