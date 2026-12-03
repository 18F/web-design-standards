import { expect } from "vitest";
import { expectFocus, focusedId, isFocused } from "#support/focus.mjs";
import { expectPopupContentFits } from "#support/layout.mjs";
import { clickCenter } from "#support/pointer.mjs";

/** Labels of the four combo boxes in the upstream multiple-instance pattern. */
export const multipleLabels = [
  "Default combo box in a usa-form",
  "Override combo box with utilities",
  "Not in a usa-form element",
  "Not in a usa-form element, custom width utilities",
];

export const combo = (page, index = 0) =>
  page.locator(".usa-combo-box").nth(index);
export const input = (page, index = 0) =>
  combo(page, index).locator(".usa-combo-box__input");
export const select = (page, index = 0) => combo(page, index).locator("select");
export const list = (page, index = 0) =>
  combo(page, index).locator('[role="listbox"]');
export const toggle = (page, index = 0) =>
  combo(page, index).locator(".usa-combo-box__toggle-list");
export const clear = (page, index = 0) =>
  combo(page, index).locator(".usa-combo-box__clear-input");
export const option = (page, name, index = 0) =>
  list(page, index).getByRole("option", { name, exact: true });
export const labelFor = async (page, index = 0) =>
  page.locator(`label[for="${await input(page, index).getAttribute("id")}"]`);

export async function expectCommitted(page, value, label = value, index = 0) {
  expect(await select(page, index).inputValue()).toBe(value);
  expect(await input(page, index).inputValue()).toBe(label);
}

export async function expectPopup(page, expanded, index = 0) {
  expect(await input(page, index).getAttribute("aria-expanded")).toBe(
    String(expanded),
  );
  expect(await list(page, index).isVisible()).toBe(expanded);
  expect(await input(page, index).getAttribute("aria-controls")).toBe(
    await list(page, index).getAttribute("id"),
  );
}

/**
 * Tabs from the page start to the button before the example, then into the
 * combo box input. `before` is the id of that button.
 */
export async function enterCombo(
  page,
  index = 0,
  { before = "before-combo-box" } = {},
) {
  await page.keyboard.press("Tab");
  expect(await focusedId(page)).toBe(before);
  await page.keyboard.press("Tab");
  expect(await focusedId(page)).toBe(
    await input(page, index).getAttribute("id"),
  );
}

/**
 * Replaces the query, moves to the first filtered option and commits it with
 * `key`. Focus returns to the input with the list closed.
 */
export async function chooseByKeyboard(page, query, key = "Enter", index = 0) {
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.type(query);
  await expectPopup(page, true, index);
  await page.keyboard.press("ArrowDown");
  const first = list(page, index).getByRole("option").first();
  expect(await focusedId(page)).toBe(await first.getAttribute("id"));
  await page.keyboard.press(key);
  await expectPopup(page, false, index);
  expect(await focusedId(page)).toBe(
    await input(page, index).getAttribute("id"),
  );
}

const comboText =
  "#combo-box-example label, #combo-hint, #combo-error-region:not([hidden]) #combo-error";

/**
 * Labels, hint, error and visible options are painted and unclipped, and the
 * page does not scroll horizontally, by `expectPopupContentFits` from
 * `#support/layout.mjs` with the combo box list and its options. Vertical
 * scrolling inside an open list and native horizontal scrolling of the input
 * value are allowed. `text` selects the label, hint and error elements outside
 * the list.
 */
export async function expectComboContentFits(page, { text = comboText } = {}) {
  await expectPopupContentFits(page, {
    text,
    popups: ".usa-combo-box__list",
    popupItems:
      ".usa-combo-box__list-option, .usa-combo-box__list-option--no-results",
  });
}

const activeOption = (page, index = 0) =>
  list(page, index).locator(".usa-combo-box__list-option--focused");

/**
 * Focuses the button before the example, then Tabs into the input. Unlike
 * enterCombo this works after earlier interaction on the page. `before` is the
 * selector of that button.
 */
export async function focusInput(page, { before = "#before-combo-box" } = {}) {
  await page.locator(before).focus();
  await page.keyboard.press("Tab");
  expect(await isFocused(input(page))).toBe(true);
}

/** From the focused input, opens the list and returns the focused option. */
export async function enterOptions(page) {
  await page.keyboard.press("ArrowDown");
  expect(await activeOption(page).isVisible()).toBe(true);
  expect(await isFocused(activeOption(page))).toBe(true);
  return activeOption(page);
}

/** Moves 20 options down so the list has to scroll. */
export async function scrollOptions(page) {
  for (let step = 0; step < 20; step += 1)
    await page.keyboard.press("ArrowDown");
  expect(
    await list(page).evaluate((element) => element.scrollTop),
  ).toBeGreaterThan(0);
  expect(await isFocused(activeOption(page))).toBe(true);
  return activeOption(page);
}

export async function selectFirst(page, options) {
  await focusInput(page, options);
  await enterOptions(page);
  await page.keyboard.press("Enter");
  expect(await input(page).inputValue()).not.toBe("");
}

export async function focusClear(page) {
  await page.keyboard.press("Tab");
  expect(await isFocused(clear(page))).toBe(true);
}

/**
 * Each combo box has one visible label that names its combobox, and icon
 * buttons with functional names.
 */
export async function expectNamesAndRoles(page, labels = ["Select a fruit"]) {
  expect(await page.locator(".usa-combo-box").count()).toBe(labels.length);
  for (const [index, text] of labels.entries()) {
    const label = await labelFor(page, index);
    expect(await label.count()).toBe(1);
    expect(await label.isVisible()).toBe(true);
    expect((await label.innerText()).trim()).toBe(text);
    expect(
      await combo(page, index)
        .getByRole("combobox", { name: text, exact: true })
        .count(),
    ).toBe(1);
    expect(await clear(page, index).getAttribute("aria-label")).toBe(
      "Clear the select contents",
    );
    expect(await toggle(page, index).getAttribute("aria-label")).toBe(
      "Toggle the dropdown list",
    );
    expect(await clear(page, index).getAttribute("type")).toBe("button");
    expect(await toggle(page, index).getAttribute("type")).toBe("button");
  }
}

/**
 * The input and both buttons are disabled through `attribute` (`disabled` or
 * `aria-disabled`), exposed as disabled, and the list is closed.
 */
export async function expectUnavailable(page, attribute) {
  for (const control of [input(page), clear(page), toggle(page)]) {
    expect(await control.isDisabled()).toBe(true);
    if (attribute === "disabled")
      expect(await control.getAttribute("disabled")).not.toBeNull();
    else expect(await control.getAttribute("aria-disabled")).toBe("true");
  }
  expect(await input(page).ariaSnapshot()).toContain("[disabled]");
  await expectPopup(page, false);
}

export async function expectExposedStatus(widget) {
  const status = widget.locator(".usa-combo-box__status");
  expect(await status.count(), "Status region count").toBe(1);
  expect(await status.getAttribute("role"), "Status region role").toBe(
    "status",
  );
  expect(
    await status.getAttribute("aria-live"),
    "Status region aria-live",
  ).not.toBe("off");
  expect(
    await widget.getByRole("status").count(),
    "Exposed status region count",
  ).toBe(1);
  return status;
}

/**
 * Tabs to combo box `index`, types each query and expects the result message
 * in the same status region that existed before typing, with focus kept on
 * the input.
 */
export async function expectStatusUpdates(page, index, queries) {
  const widget = combo(page, index);
  const field = input(page, index);
  const status = await expectExposedStatus(widget);
  expect((await status.textContent()).trim()).toBe("");
  const original = await status.elementHandle();
  for (let step = 0; step < 24 && !(await isFocused(field)); step += 1)
    await page.keyboard.press("Tab");
  expect(await isFocused(field)).toBe(true);
  await page.evaluate(() => {
    window.statusQueryFocus = [];
    document.addEventListener("focusin", (event) =>
      window.statusQueryFocus.push(event.target),
    );
  });
  for (const [text, message, count] of queries) {
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.type(text);
    await expectExposedStatus(widget);
    expect(
      await status.evaluate((element, first) => element === first, original),
    ).toBe(true);
    expect((await original.textContent()).trim()).toBe(message);
    expect(await field.inputValue()).toBe(text);
    expect(await isFocused(field)).toBe(true);
    expect(await page.evaluate(() => document.hasFocus())).toBe(true);
    expect(
      await field.evaluate(
        (element) =>
          window.statusQueryFocus.filter((target) => target !== element).length,
      ),
    ).toBe(0);
    expect(await list(page, index).getByRole("option").count()).toBe(count);
  }
  await original.dispose();
}

/**
 * Presses `key` up to three times until `target` has focus, then expects the
 * list closed and the committed value unchanged.
 */
export async function expectTabLeaves(page, { key, target, expanded, values }) {
  if (expanded) {
    await page.keyboard.press("ArrowDown");
    await expectPopup(page, true);
    expect(await list(page).getByRole("option").count()).toBeGreaterThan(0);
  }
  for (let step = 0; step < 3 && (await focusedId(page)) !== target; step += 1)
    await page.keyboard.press(key);
  await expectFocus(page, target);
  await expectPopup(page, false);
  for (const [index, value] of values.entries())
    expect(await select(page, index).inputValue()).toBe(value);
}

export async function expectKeyboardClear(page) {
  expect(await clear(page).isVisible()).toBe(true);
  await page.keyboard.press("Tab");
  expect(await isFocused(clear(page))).toBe(true);
  await page.keyboard.press("Space");
  await expectCommitted(page, "", "");
  expect(await isFocused(input(page))).toBe(true);
  await expectPopup(page, false);
}

/**
 * Replaces a preset `value` shown as `label` with an unmatched query, then
 * leaves with `key`. `before` is the id of the button before the example.
 * When `through` is set, the first `key` press moves focus to it with the list
 * still open, and a second press leaves.
 */
export async function expectQueryAbandoned(
  page,
  key,
  target,
  {
    value = "blackberry",
    label = "Blackberry",
    before = "before-combo-box",
    through,
  } = {},
) {
  await enterCombo(page, 0, { before });
  await expectCommitted(page, value, label);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("zzzz");
  await expectPopup(page, true);
  expect(await input(page).inputValue()).toBe("zzzz");
  expect(await select(page).inputValue()).toBe(value);
  await page.keyboard.press(key);
  if (through) {
    expect(await isFocused(through)).toBe(true);
    await expectPopup(page, true);
    await page.keyboard.press(key);
  }
  await expectPopup(page, false);
  await expectCommitted(page, value, label);
  expect(await focusedId(page)).toBe(
    target ?? (await input(page).getAttribute("id")),
  );
}

/**
 * Tab moves from the `before` button straight to the `after` button, and
 * clicks on the input and toggle neither open the list nor change `value`.
 */
export async function expectDisabledInert(
  page,
  value,
  { before = "before-combo-box", after = "after-combo-box" } = {},
) {
  expect(await input(page).isDisabled()).toBe(true);
  expect(await toggle(page).isDisabled()).toBe(true);
  await page.keyboard.press("Tab");
  await expectFocus(page, before);
  await page.keyboard.press("Tab");
  await expectFocus(page, after);
  for (const control of [input(page), toggle(page)]) {
    await clickCenter(page, control);
    await expectPopup(page, false);
    expect(await select(page).inputValue()).toBe(value);
  }
}

/**
 * Each attempt starts from a fresh page. None may open the list or change the
 * value of an aria-disabled combo box. The attempts type `query` and click the
 * option named `optionName`. `before` is the id of the button before the
 * example.
 */
export async function expectAriaDisabledInert(
  page,
  open,
  variant,
  label,
  { query = "apple", optionName = "Apple", before = "before-combo-box" } = {},
) {
  const attempts = {
    typing: () => page.keyboard.type(query),
    arrow: () => page.keyboard.press("ArrowDown"),
    toggle: () => clickCenter(page, toggle(page)),
    keyboardOption: async () => {
      await page.keyboard.press("ArrowDown");
      if (await list(page).isVisible()) {
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Enter");
      }
    },
    pointerOption: async () => {
      await clickCenter(page, toggle(page));
      if (await list(page).isVisible())
        await clickCenter(page, option(page, optionName));
    },
  };
  for (const attempt of Object.values(attempts)) {
    await open(variant);
    const original = await select(page).inputValue();
    expect(await input(page).getAttribute("aria-disabled")).toBe("true");
    await enterCombo(page, 0, { before });
    await attempt();
    await expectCommitted(page, original, label);
    await expectPopup(page, false);
  }
}

/**
 * The aria-disabled clear button is hidden, and Tab moves from the input to
 * the `after` button with `value` unchanged.
 */
export async function expectAriaDisabledClearSkipped(
  page,
  value,
  { before = "before-combo-box", after = "after-combo-box" } = {},
) {
  expect(await clear(page).getAttribute("aria-disabled")).toBe("true");
  expect(await clear(page).isVisible()).toBe(false);
  await enterCombo(page, 0, { before });
  await page.keyboard.press("Tab");
  await expectFocus(page, after);
  expect(await select(page).inputValue()).toBe(value);
}
