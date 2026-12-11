import { expect } from "vitest";
import { unfocusedShot } from "./pixels.mjs";

// The id of the element that has keyboard focus, or null.
export const focusedId = (page) => page.locator(":focus").getAttribute("id");

// Whether the element `locator` resolves to has keyboard focus. An element
// in a shadow root is compared with that root's active element, since the
// document's is the root's host.
export const isFocused = (locator) =>
  locator.evaluate(
    (element) => element === element.getRootNode().activeElement,
  );

// Whether the element that has keyboard focus matches the CSS `selector`.
export const activeMatches = (page, selector) =>
  page.evaluate(
    (query) => document.activeElement?.matches(query) ?? false,
    selector,
  );

// A short description of the focused element for failure messages, looking
// through open shadow roots to the element inside them that has focus.
export const focusedDescription = (page) =>
  page.evaluate(() => {
    let element = document.activeElement;
    while (element.shadowRoot?.activeElement)
      element = element.shadowRoot.activeElement;
    return `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""} ${(element.textContent || element.getAttribute("aria-label") || element.className).trim().replace(/\s+/g, " ")}`;
  });

/** Keyboard focus is on `locator`, described by `name` in the failure. */
export async function expectFocusOn(page, locator, name) {
  expect(
    await isFocused(locator),
    `Focus must be on ${name}, not ${await focusedDescription(page)}`,
  ).toBe(true);
}

// Keyboard focus is on an element matching the CSS `selector`, which names
// itself in the failure.
export async function expectFocusMatches(page, selector) {
  expect(
    await activeMatches(page, selector),
    `Focus must be on ${selector}`,
  ).toBe(true);
}

export async function expectFocus(page, id) {
  expect(await focusedId(page)).toBe(id);
}

export async function pressTimes(page, key, times) {
  for (let press = 0; press < times; press += 1) await page.keyboard.press(key);
}

// Presses `key` once per id and expects focus on each id in turn.
export async function expectFocusSequence(page, key, ids) {
  for (const id of ids) {
    await page.keyboard.press(key);
    await expectFocus(page, id);
  }
}

// Presses `key` until `target`, a Locator or a CSS selector, has focus and
// returns the number of presses. Real keys only: focus is never placed on a
// product control by script. `from` is a CSS selector for a sentinel that is
// focused first, `afterPress` runs after every press, and the walk fails
// after `limit` presses.
export async function tabTo(
  page,
  target,
  { key = "Tab", limit = 12, from, afterPress } = {},
) {
  const reached = () =>
    typeof target === "string"
      ? activeMatches(page, target)
      : isFocused(target);
  if (from) await page.locator(from).focus();
  for (let presses = 0; ; presses += 1) {
    if (await reached()) return presses;
    if (presses === limit) break;
    await page.keyboard.press(key);
    await afterPress?.();
  }
  return expect.fail(
    `${key} did not reach ${target} in ${limit} presses; focus is on ${await focusedDescription(page)}`,
  );
}

// Tabs to the CSS `selector` with tabTo, pressing Shift+Tab when it comes
// before the focused element, as a keyboard user moves back to an earlier
// control. Tab never wraps there, because Firefox Tab leaves the page from the
// last element instead of wrapping to the first.
export async function tabToward(page, selector) {
  const behindFocus = await page.locator(selector).evaluate((target) => {
    const focused = document.activeElement ?? document.body;
    return (
      focused !== document.body &&
      Boolean(
        target.compareDocumentPosition(focused) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      )
    );
  });
  return tabTo(page, selector, behindFocus ? { key: "Shift+Tab" } : {});
}

/**
 * The position of the focused element among the elements matching the CSS
 * `selector`, or -1 when focus is elsewhere.
 */
export const focusedIndex = (page, selector) =>
  page.evaluate(
    (query) =>
      [...document.querySelectorAll(query)].indexOf(document.activeElement),
    selector,
  );

/**
 * Presses `key` once per label in `labels` from a sentinel, expecting each
 * press to land on the next of the links matching the CSS `selector` in
 * document order, or on the previous one for Shift+Tab. Tab starts from
 * `#before-<name>` and Shift+Tab from `#after-<name>`; with `leave`, one more
 * press must reach the sentinel on the other side. `visit(index, before)`
 * runs on each link, where `before` is what `beforePress(index)` returned
 * just before that press, given the position of the link that press must
 * reach: by default nothing, or with `unfocusedShots` an unfocusedShot, the
 * viewport before focus moves. With `nameFailures`, a failure in `visit`
 * starts with the link's position and label, for links whose focus
 * description says little, such as image links.
 */
export async function expectTabThroughLinks(
  page,
  labels,
  {
    name,
    selector,
    key = "Tab",
    leave = false,
    visit = async () => {},
    unfocusedShots = false,
    beforePress = unfocusedShots ? () => unfocusedShot(page) : async () => {},
    nameFailures = false,
  },
) {
  const forward = key === "Tab";
  const order = labels.map((_, index) =>
    forward ? index : labels.length - 1 - index,
  );
  await page.locator(`#${forward ? "before" : "after"}-${name}`).focus();
  for (const [press, index] of order.entries()) {
    const before = await beforePress(index);
    await page.keyboard.press(key);
    expect(
      await focusedIndex(page, selector),
      `${key} ${press + 1} must reach link ${index + 1}, "${labels[index]}", not ${await focusedDescription(page)}`,
    ).toBe(index);
    try {
      await visit(index, before);
    } catch (error) {
      if (nameFailures)
        error.message = `Link ${index + 1}, "${labels[index]}": ${error.message}`;
      throw error;
    }
  }
  if (!leave) return;
  await expectKeyLeavesToSentinel(page, key, { name, noun: "link" });
}

// Presses `key`, Tab or Shift+Tab, once from the last or first of a
// component's controls and expects focus to leave for the sentinel on that
// side, `#after-<name>` or `#before-<name>`. `noun` names the control in a
// failure: "link", "control" or "card link".
export async function expectKeyLeavesToSentinel(page, key, { name, noun }) {
  await page.keyboard.press(key);
  const [edge, side] = key === "Tab" ? ["last", "after"] : ["first", "before"];
  expect(
    await activeMatches(page, `#${side}-${name}`),
    `${key} from the ${edge} ${noun} must reach the sentinel ${side}, not ${await focusedDescription(page)}`,
  ).toBe(true);
}

// Focuses the sentinel after a component, `#after-<name>`, and presses
// Shift+Tab once per control, `count` of them, expecting each press to reach
// the previous control in document order: after the press to control
// `index`, counted from 0, `focused(page)` must equal `expected(index)`, and
// a failure names the control with `describe(index)`. One more press must
// then leave for the sentinel before the component, with `noun` as
// expectKeyLeavesToSentinel takes it.
export async function expectShiftTabThroughControls(
  page,
  { name, count, focused, expected, describe, noun },
) {
  await page.locator(`#after-${name}`).focus();
  for (let index = count - 1; index >= 0; index -= 1) {
    await page.keyboard.press("Shift+Tab");
    expect(
      await focused(page),
      `Shift+Tab ${count - index} must reach ${describe(index)}, not ${await focusedDescription(page)}`,
    ).toEqual(expected(index));
  }
  await expectKeyLeavesToSentinel(page, "Shift+Tab", { name, noun });
}
