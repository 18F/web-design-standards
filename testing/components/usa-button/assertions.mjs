import { expect } from "vitest";
import {
  expectEdgeContrastInStates,
  expectFocusRingContrastOnEach,
  expectFocusRingOnEach,
  expectTextContrast,
  expectTextContrastInStates,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { tabTo } from "#support/focus.mjs";
import { expectForcedEdgeAndTextContrast } from "#support/forced-colors.mjs";
import { expectControlsFit } from "#support/layout.mjs";
import { trimmedText } from "#support/text.mjs";

export const allButtons = (page) => page.locator(".usa-button");
/**
 * Edge and ring sampling skips points on any other button or inside its
 * outline, such as the Focus demo's static ring.
 */
const neighbors = ".usa-button";
/** Native disabled buttons are not focusable; aria-disabled ones are. */
const focusableButtons = (page) => page.locator(".usa-button:not(:disabled)");
/** Disabled and aria-disabled buttons are both left out. */
export const enabledSelector =
  '.usa-button:not(:disabled):not([aria-disabled="true"])';
export const disabledButtons = (page) =>
  page.locator('.usa-button:disabled, .usa-button[aria-disabled="true"]');
const unstyledButtons = (page) => page.locator(".usa-button--unstyled");
export const buttonNamed = (page, label) =>
  allButtons(page).filter({ hasText: new RegExp(`^\\s*${label}\\s*$`) });
export const beforeButtons = (page) => page.locator("#before-button");

/** Tab from the sentinel until the button labelled `label` has focus. */
export const tabToButton = (page, label) =>
  tabTo(page, buttonNamed(page, label), { from: "#before-button", limit: 20 });

/** tabToButton for a button locator, found again by its label. */
export const tabByLabel = async (page, button) =>
  tabToButton(page, await trimmedText(button));

export async function focusableLabels(page) {
  return focusableButtons(page).evaluateAll((elements) =>
    elements.map((element) => element.textContent.trim()),
  );
}

/**
 * expectFocusRingOnEach over the focusable buttons, Tabbing from the
 * sentinel. The Focus demo paints its ring with the static usa-focus class, so
 * its image does not change when it receives keyboard focus. `complete` checks
 * the whole ring, including where it crosses a neighbor.
 */
export const expectFocusRingOnEachFocusableButton = (
  page,
  { complete = false } = {},
) =>
  expectFocusRingOnEach(page, {
    selector: ".usa-button:not(:disabled)",
    from: "#before-button",
    staticRing: ".usa-focus",
    neighbors,
    complete,
    noun: "buttons",
  });

/**
 * expectFocusRingContrastOnEach over the focusable buttons, Tabbing from the
 * sentinel, on the dark inverse background too.
 */
export const expectFocusRingContrastOnEachButton = (page) =>
  expectFocusRingContrastOnEach(page, {
    selector: ".usa-button:not(:disabled)",
    from: "#before-button",
    neighbors,
    noun: "buttons",
  });

/**
 * expectTextContrastInStates over the enabled buttons; disabled and
 * aria-disabled buttons are exempt.
 */
export const expectTextContrastInEachState = (page) =>
  expectTextContrastInStates(page, {
    selector: enabledSelector,
    tab: tabByLabel,
    noun: "buttons",
  });

/**
 * expectEdgeContrastInStates over the enabled outline buttons: their stroke
 * against the surface around them.
 */
export const expectOutlineStrokeInEachState = (page) =>
  expectEdgeContrastInStates(page, {
    selector: `${enabledSelector}.usa-button--outline:not(.usa-button--unstyled)`,
    tab: tabByLabel,
    neighbors,
    noun: "outline buttons",
  });

/**
 * Every focusable button's label, with aria-disabled ones left out: they
 * are disabled controls and exempt, like native disabled ones.
 */
export async function expectEnabledTextContrast(page, state) {
  const buttons = await page
    .locator('.usa-button:not(:disabled):not([aria-disabled="true"])')
    .all();
  expect(buttons.length).toBeGreaterThan(0);
  for (const button of buttons) await expectTextContrast(button, { state });
}

/**
 * Every enabled button with a box, not the unstyled ones, paints an edge
 * that contrasts with the page and a label that contrasts with its fill.
 */
export const expectForcedBoundaries = (page) =>
  expectForcedEdgeAndTextContrast(page, {
    selector:
      '.usa-button:not(:disabled):not([aria-disabled="true"]):not(.usa-button--unstyled)',
    neighbors,
  });

/** Idle, hovered, pressed and keyboard-focused. */
export async function expectUnstyledUnderlinedInEachState(page) {
  const buttons = await unstyledButtons(page).all();
  expect(buttons.length).toBeGreaterThan(0);
  for (const button of buttons) {
    const name = await trimmedText(button);
    await expectUnderlinePainted(page, button, `${name} idle`);
    if (await button.isDisabled()) continue;
    await button.hover();
    await expectUnderlinePainted(page, button, `${name} hovered`);
    await page.mouse.down();
    await expectUnderlinePainted(page, button, `${name} pressed`);
    // Release off the button so the press is cancelled, not activated.
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await tabToButton(page, name);
    await expectUnderlinePainted(page, button, `${name} focused`);
  }
}

/**
 * expectControlsFit over the buttons. Unstyled buttons have no padding and a
 * line height of 1, so they are the unboxed ones.
 */
export const expectButtonsFit = (page) =>
  expectControlsFit(page, {
    selector: ".usa-button",
    unboxed: ".usa-button--unstyled",
    noun: "Button",
  });
