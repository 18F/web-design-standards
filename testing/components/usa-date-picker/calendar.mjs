import { expect } from "vitest";
import { expectFocusMatches, tabTo } from "#support/focus.mjs";

export const input = ".usa-date-picker__external-input";
export const internal = ".usa-date-picker__internal-input";
export const toggle = ".usa-date-picker__button";
export const calendar = ".usa-date-picker__calendar";
export const status = ".usa-date-picker__status";
export const openCalendar = `${calendar}:not([hidden])`;
export const focusedDate = `${openCalendar} .usa-date-picker__calendar__date--focused`;
export const focusedChoice = (view) =>
  view === "date"
    ? focusedDate
    : `.usa-date-picker__calendar__${view}--focused`;
export const selectionButton = (view) =>
  `.usa-date-picker__calendar__${view}-selection`;

export const formatted = (iso) => {
  const [year, month, day] = iso.split("-");
  return `${month}/${day}/${year}`;
};

/**
 * Tabs from the page start through the field to the toggle, opens the
 * calendar with Enter and, for the month or year view, opens that view from
 * its selection button. Focus ends on the view's focused choice.
 */
export async function openByKeyboard(page, view = "date") {
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, "#before-date-picker");
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, input);
  await page.keyboard.press("Tab");
  await expectFocusMatches(page, toggle);
  await page.keyboard.press("Enter");
  expect(await page.locator(openCalendar).count(), "Open calendar count").toBe(
    1,
  );
  await expectFocusMatches(page, focusedDate);
  if (view !== "date") await openView(page, view);
}

/**
 * From focus in the open calendar, Shift+Tabs to the month or year selection
 * button and opens that `view` with Enter. Focus ends on the view's focused
 * choice. `scope` selects one date picker when the page has several.
 */
export async function openView(page, view, scope = "") {
  const within = (selector) => (scope ? `${scope} ${selector}` : selector);
  await tabTo(page, within(selectionButton(view)), { key: "Shift+Tab" });
  await page.keyboard.press("Enter");
  await expectFocusMatches(page, within(focusedChoice(view)));
}
