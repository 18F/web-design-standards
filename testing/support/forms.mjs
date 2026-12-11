import { expect } from "vitest";
import { tabTo } from "./focus.mjs";

// Opens `variant` with a suite's `open` fixture, at `viewport` when given,
// then sets dir="rtl" on the root element as a right-to-left consumer page
// does and expects main to lay out right to left. The shipped markup and
// styles are unchanged.
export async function openRightToLeft(page, open, variant, { viewport } = {}) {
  if (viewport) await page.setViewportSize(viewport);
  await open(variant);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  expect(
    await page
      .locator("main")
      .evaluate((element) => getComputedStyle(element).direction),
  ).toBe("rtl");
}

// The autocomplete field name of `field` (any `{ id }`) is one of `purposes`,
// which tells browsers and assistive technology which personal data the field
// asks for.
export async function expectInputPurpose(page, field, purposes) {
  const tokens = (
    (await page.locator(`#${field.id}`).getAttribute("autocomplete")) ?? ""
  )
    .trim()
    .toLowerCase()
    .split(/\s+/);
  expect(
    purposes.includes(tokens.at(-1)),
    `${field.id} must name its purpose as ${purposes.join(" or ")}, not "${tokens.join(" ")}"`,
  ).toBe(true);
}

// Puts `text` on the clipboard with the keyboard, from a test-only textarea
// appended to the page and removed afterwards, so a paste check never copies
// from the field under test, whose script may act on the copy shortcut's keys
// (a masked field reformats its value on keyup).
export async function copyText(page, text) {
  await page.evaluate(() => {
    const source = document.createElement("textarea");
    source.id = "clipboard-source";
    document.body.append(source);
    source.focus();
  });
  await page.keyboard.insertText(text);
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("ControlOrMeta+C");
  await page.locator("#clipboard-source").evaluate((source) => source.remove());
}

// Tabs to the submit control matching the CSS `submit` with tabTo, submits
// its form with Space and expects `entries`, the submitted name and value
// pairs, where a disabled field has no entry. Fixture contract: the page
// starts `window.submissions` as an empty array and, on each submit event,
// pushes the form's FormData entries onto it as an array of [name, value]
// pairs.
export async function submitWithKeyboard(page, entries, { submit }) {
  await tabTo(page, submit);
  const before = await page.evaluate(() => window.submissions.length);
  await page.keyboard.press("Space");
  const submissions = await page.evaluate(() => window.submissions);
  expect(submissions, "Submission count").toHaveLength(before + 1);
  expect(submissions.at(-1), "Submitted fields").toEqual(entries);
}

// The validation helpers below rely on a suite fixture convention, not the
// shared shell: the form's hint and error messages have the IDs
// `<name>-hint` and `<name>-error`.

// Replaces the text of the `name` fixture's `#<name>-hint` and
// `#<name>-error` with `hint` and `error`.
export async function lengthenHintAndError(page, name, { hint, error }) {
  for (const [selector, text] of [
    [`#${name}-hint`, hint],
    [`#${name}-error`, error],
  ]) {
    await page.locator(selector).evaluate((element, value) => {
      element.textContent = value;
    }, text);
  }
}

// Submits the `name` fixture's empty validation form with the button named
// `submit` (by default Continue, as in the USWDS suites' forms) and waits for
// `#<name>-error` to show.
export async function showError(page, name, { submit = "Continue" } = {}) {
  await page.getByRole("button", { name: submit, exact: true }).click();
  await expect
    .poll(() => page.locator(`#${name}-error`).isVisible())
    .toBe(true);
}
