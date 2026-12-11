import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";
import { fontsSettled } from "#support/isolation.mjs";

/** The element a disclosure button's aria-controls names. */
export const controlledBy = async (button) =>
  button.page().locator(`[id="${await button.getAttribute("aria-controls")}"]`);

/**
 * The button's aria-expanded value with `target`'s shown state and, with
 * `hiddenAttribute`, its `hidden` attribute.
 */
async function disclosureState(button, target, hiddenAttribute) {
  return {
    expanded: await button.getAttribute("aria-expanded"),
    ...(hiddenAttribute && {
      hidden: await target.evaluate((element) => element.hidden),
    }),
    visible: await target.evaluate((element) => element.checkVisibility()),
  };
}

/**
 * The disclosure button reports `open`, and the content it shows and hides
 * is shown exactly when it is open. The content is `target`, by default the
 * element the button's aria-controls names, and `label` names the state in
 * the failure. By default the content must also hide with the `hidden`
 * attribute, as USWDS disclosures do; pass `hiddenAttribute: false` for one
 * that hides it another way.
 */
export async function expectDisclosureOpen(
  button,
  open,
  { label = "Disclosure state", target, hiddenAttribute = true } = {},
) {
  expect(
    await disclosureState(
      button,
      target ?? (await controlledBy(button)),
      hiddenAttribute,
    ),
    label,
  ).toEqual({
    expanded: String(Boolean(open)),
    ...(hiddenAttribute && { hidden: !open }),
    visible: Boolean(open),
  });
}

/**
 * Tabs to the disclosure button from the CSS selector `from`, opens it with
 * Enter, checks it opened as expectDisclosureOpen does with `label` and
 * `target`, and waits for the fonts the shown content requests.
 */
export async function openWithEnter(
  page,
  button,
  { from, label, target } = {},
) {
  await tabTo(page, button, { from });
  await page.keyboard.press("Enter");
  await expectDisclosureOpen(button, true, { label, target });
  await fontsSettled(page);
  return button;
}
