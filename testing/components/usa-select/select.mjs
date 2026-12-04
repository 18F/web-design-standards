import { expectFocus } from "#support/focus.mjs";

export const selectId = "options";

export const label = "Dropdown label";

/** The options of the single story, in source order. */
export const singleOptions = ["- Select -", "Option A", "Option B", "Option C"];

/** The options of the multiple test pattern, in source order. */
export const multipleOptions = [
  "- Select -",
  "Option A",
  "Option B",
  "Option C - A longer text option than the select box",
  "Option E",
  "Option F",
  "Option G",
];

export const selectLocator = (page) => page.locator(`#${selectId}`);

/**
 * The select's value and the index of each selected option. The multiple
 * test pattern repeats option values, so indexes tell its options apart.
 */
export const selectState = (page) =>
  selectLocator(page).evaluate((select) => ({
    value: select.value,
    selected: [...select.selectedOptions].map((option) => option.index),
  }));

/** The state with only the option at `index` selected. */
export const chosen = (page, index) =>
  selectLocator(page).evaluate(
    (select, at) => ({ value: select.options[at].value, selected: [at] }),
    index,
  );

/** Records the selected indexes at every change event from now on. */
export const recordChanges = (page) =>
  selectLocator(page).evaluate((select) => {
    window.selectChanges = [];
    select.addEventListener("change", () =>
      window.selectChanges.push(
        [...select.selectedOptions].map((option) => option.index),
      ),
    );
  });

export const recordedChanges = (page) =>
  page.evaluate(() => window.selectChanges);

/** Tabs from the sentinel to the select. */
export async function tabToSelect(page) {
  await page.locator("#before-select").focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, selectId);
}

/**
 * The middle of the option at `index` in the multiple list, in viewport
 * coordinates rounded to whole pixels, after scrolling it into the list's
 * view. Playwright treats
 * list box options as hidden and WebKit gives them no bounding box, so the
 * page measures them.
 */
export const optionPoint = (page, index) =>
  selectLocator(page).evaluate((select, at) => {
    const option = select.options[at];
    option.scrollIntoView({ block: "nearest" });
    const box = option.getBoundingClientRect();
    return {
      x: Math.round(box.x + box.width / 2),
      y: Math.round(box.y + box.height / 2),
    };
  }, index);

/** Clicks the option at `index` in the multiple list, holding `modifiers`. */
export async function clickOption(page, index, modifiers = []) {
  const point = await optionPoint(page, index);
  for (const key of modifiers) await page.keyboard.down(key);
  await page.mouse.click(point.x, point.y);
  for (const key of modifiers.toReversed()) await page.keyboard.up(key);
}
