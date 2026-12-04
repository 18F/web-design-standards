import { expect } from "vitest";

/** The button titles of every five-item story. */
export const titles = [
  "First Amendment",
  "Second Amendment",
  "Third Amendment",
  "Fourth Amendment",
  "Fifth Amendment",
];

export const example = (page) => page.locator("#accordion-example");
export const buttons = (page) => page.locator(".usa-accordion__button");
export const buttonAt = (page, index) => buttons(page).nth(index);

/**
 * The panel IDs of a five-item story rendered with `prefix`. A button is
 * identified by the panel it controls because the template gives it no ID.
 */
export const panelIds = (prefix = "") =>
  [1, 2, 3, 4, 5].map((item) => `${prefix}a${item}`);

/** The focused element's ID, or for an accordion button its aria-controls. */
const focusedControl = (page) =>
  page.evaluate(
    () =>
      document.activeElement.id ||
      document.activeElement.getAttribute("aria-controls"),
  );

export async function expectFocusedControl(page, id) {
  expect(await focusedControl(page), "Focused control").toBe(id);
}

/** Presses `key` once per id and expects each id in turn to hold focus. */
export async function expectTabSequence(page, key, ids) {
  for (const id of ids) {
    await page.keyboard.press(key);
    await expectFocusedControl(page, id);
  }
}

/**
 * Tabs from the sentinel to the button at `index`; every earlier button must
 * be a tab stop and no earlier panel may hold focusable content.
 */
export async function tabToButton(page, index, prefix = "") {
  await page.locator("#before-accordion").focus();
  await expectTabSequence(page, "Tab", panelIds(prefix).slice(0, index + 1));
}

/**
 * Each button's aria-expanded value with its panel's hidden attribute and
 * rendered visibility.
 */
export const panelStates = (page) =>
  buttons(page).evaluateAll((elements) =>
    elements.map((button) => {
      const panel = document.getElementById(
        button.getAttribute("aria-controls"),
      );
      return {
        expanded: button.getAttribute("aria-expanded"),
        hidden: panel.hidden,
        visible: panel.checkVisibility(),
      };
    }),
  );

/**
 * Exactly the panels at the `open` indices are expanded and shown; every
 * other button reports collapsed and its panel is hidden.
 */
export async function expectOpenPanels(page, open) {
  const states = await panelStates(page);
  expect(states, "Panel states").toHaveLength(5);
  expect(states, "Panel states").toEqual(
    states.map((_, index) =>
      open.includes(index)
        ? { expanded: "true", hidden: false, visible: true }
        : { expanded: "false", hidden: true, visible: false },
    ),
  );
}
