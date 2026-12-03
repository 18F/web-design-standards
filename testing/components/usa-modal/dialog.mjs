import { expect } from "vitest";
import { activeMatches, focusedDescription, tabTo } from "#support/focus.mjs";

/**
 * USWDS moves each modal into a body-level wrapper that carries role=dialog.
 */
export const wrapper = ".usa-modal-wrapper";
export const opener = "[data-open-modal]";
export const closeButton = `${wrapper} .usa-modal__close`;
export const footerAction = (n) =>
  `${wrapper} .usa-modal__footer li:nth-child(${n}) button`;
export const dateInput = `${wrapper} .usa-date-picker__external-input`;
export const dateButton = `${wrapper} .usa-date-picker__button`;
export const comboInput = `${wrapper} .usa-combo-box__input`;

export const openCount = (page) =>
  page.locator(`${wrapper}.is-visible`).count();

const unsaved = {
  heading: "Are you sure you want to continue?",
  description: "You have unsaved changes that will be lost.",
  actions: ["Continue without saving", "Go back"],
};

/**
 * The copy each variant ships with. Integrations keep the default copy unless
 * they rewrite it.
 */
export const shipped = {
  default: { ...unsaved, id: 1, opener: "Open default modal" },
  large: { ...unsaved, id: 2, opener: "Open large modal" },
  "forced-action": {
    id: 3,
    opener: "Open modal with forced action",
    heading: "Your session will end soon.",
    description:
      "You’ve been inactive for too long. Please choose to stay signed in or sign out. Otherwise, you’ll be signed out automatically in 5 minutes.",
    actions: ["Yes, stay signed in", "Sign out"],
  },
  "nested-form": { ...unsaved, id: 1, opener: "Open default modal" },
};

/**
 * Opens the page, clicks the opener by its accessible name and returns the
 * dialog found by its accessible name.
 */
export async function openByClick(page, openModal, name) {
  const { opener: openerName, heading } = shipped[name] ?? shipped.default;
  await openModal(name);
  await page.getByRole("button", { name: openerName, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: heading, exact: true });
  expect(await dialog.count()).toBe(1);
  return dialog;
}

export async function expectOpen(page) {
  expect(await openCount(page)).toBe(1);
  expect(
    await activeMatches(page, `${wrapper} *`),
    `Focus must be inside the dialog, not ${await focusedDescription(page)}`,
  ).toBe(true);
}

export async function expectClosedAt(page, selector = opener) {
  expect(await openCount(page)).toBe(0);
  expect(
    await activeMatches(page, selector),
    `Focus must return to ${selector}, not ${await focusedDescription(page)}`,
  ).toBe(true);
}

/** Tab from the page start to the opener and press `key` on it. */
export async function openWithKey(page, key = "Enter") {
  await page.keyboard.press("Tab");
  expect(await activeMatches(page, "#before-modal")).toBe(true);
  await page.keyboard.press("Tab");
  expect(await activeMatches(page, opener)).toBe(true);
  await page.keyboard.press(key);
  await expectOpen(page);
}

/**
 * Presses `key` until `selector` has focus, requiring focus to stay inside the
 * open dialog on every step.
 */
export const tabWithinDialog = (page, selector, key = "Tab") =>
  tabTo(page, selector, { key, afterPress: () => expectOpen(page) });

/** Presses `key` once per selector and expects focus on each in turn. */
export async function expectFocusOrder(page, key, selectors) {
  for (const selector of selectors) {
    await page.keyboard.press(key);
    expect(
      await activeMatches(page, selector),
      `${key} must reach ${selector}, not ${await focusedDescription(page)}`,
    ).toBe(true);
    expect(await openCount(page)).toBe(1);
  }
}

/** The overlay fades in. Visual checks sample the final painted state. */
export async function waitForPaint(page) {
  await page.waitForFunction(
    (selector) =>
      getComputedStyle(document.querySelector(selector)).opacity === "1",
    `${wrapper}.is-visible`,
  );
}

/** A point on the overlay outside the dialog box. */
export async function overlayPoint(page) {
  const dialog = await page.locator(`${wrapper} .usa-modal`).boundingBox();
  expect(dialog).not.toBeNull();
  const { width, height } = page.viewportSize();
  const point = [
    { x: 5, y: 5 },
    { x: width - 5, y: 5 },
    { x: 5, y: height - 5 },
  ].find(
    ({ x, y }) =>
      x < dialog.x ||
      x > dialog.x + dialog.width ||
      y < dialog.y ||
      y > dialog.y + dialog.height,
  );
  expect(point, "The overlay must be exposed around the dialog").toBeDefined();
  return point;
}

export async function center(page, selector) {
  const box = await page.locator(selector).boundingBox();
  expect(box, `${selector} must be rendered`).not.toBeNull();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
