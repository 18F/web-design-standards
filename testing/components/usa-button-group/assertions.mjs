import { expect } from "vitest";
import {
  expectDisabledLightnessDifference,
  expectEdgeContrast,
  expectEdgeContrastInStates,
  expectFocusRingContrastOnEach,
  expectFocusRingOnEach,
  expectTextContrast,
  expectTextContrastInStates,
  insideEdgeColor,
  solidColors,
} from "#support/color.mjs";
import { tabTo } from "#support/focus.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { trimmedText } from "#support/text.mjs";
import { enabledSelector } from "#components/usa-button/assertions.mjs";

export const groupButtons = (page) => page.locator(".usa-button");
/** Native disabled buttons are not focusable; aria-disabled ones are. */
export const focusableSelector = ".usa-button:not(:disabled)";
export const beforeGroups = (page) => page.locator("#before-button-group");

/**
 * Labels repeat from one segmented group to the next, so a button is named by
 * its label and the number of the group it sits in, counting nested groups in
 * document order: "Hybrid in group 2". Any other element is named by its id.
 * Called with no argument, it names the focused element.
 */
function buttonName(element = document.activeElement) {
  if (!element?.matches(".usa-button"))
    return element?.id ? `#${element.id}` : String(element?.tagName);
  const groups = [...document.querySelectorAll(".usa-button-group")];
  const group = groups.indexOf(element.closest(".usa-button-group")) + 1;
  return `${element.textContent.trim()} in group ${group}`;
}

export const nameOf = (button) => button.evaluate(buttonName);
export const focusedName = (page) => page.evaluate(buttonName);
/** "in group 2": where a button sits, for messages that already quote it. */
const placeOf = async (button) =>
  (await nameOf(button)).replace(/^.* (in group \d+)$/, "$1");

/** The name of every element at `locator`, in document order. */
export async function namesOf(locator) {
  const names = [];
  for (const element of await locator.all()) names.push(await nameOf(element));
  return names;
}

/**
 * Tab onto `button` with real keys. Focus already on an earlier button walks
 * on from there; focus on the button itself, such as after a mouse press,
 * steps back once and returns, so the button ends with keyboard focus;
 * anywhere else, the walk starts at the sentinel before the groups.
 */
export async function tabToButton(page, button) {
  const position = await button.evaluate((element) => {
    const focused = document.activeElement;
    if (focused === element) return "self";
    const earlier =
      focused?.matches(".usa-button") &&
      Boolean(
        element.compareDocumentPosition(focused) &
        Node.DOCUMENT_POSITION_PRECEDING,
      );
    return earlier ? "earlier" : "elsewhere";
  });
  if (position === "self") await page.keyboard.press("Shift+Tab");
  return tabTo(page, button, {
    from: position === "elsewhere" ? "#before-button-group" : undefined,
    limit: 40,
  });
}

/**
 * Tab from the sentinel before the groups to the one after them, then
 * Shift+Tab back. Focus visits each of the `count` focusable buttons in
 * document order, skipping native disabled buttons, and leaves the groups in
 * both directions.
 */
export async function expectTabOrder(page, count) {
  const names = await namesOf(page.locator(focusableSelector));
  expect(names, "Focusable buttons").toHaveLength(count);
  await beforeGroups(page).focus();
  for (const [index, name] of names.entries()) {
    await page.keyboard.press("Tab");
    expect(await focusedName(page), `Tab ${index + 1}`).toBe(name);
  }
  await page.keyboard.press("Tab");
  expect(await focusedName(page), "Tab after the last button").toBe(
    "#after-button-group",
  );
  for (const [index, name] of [...names].reverse().entries()) {
    await page.keyboard.press("Shift+Tab");
    expect(await focusedName(page), `Shift+Tab ${index + 1}`).toBe(name);
  }
  await page.keyboard.press("Shift+Tab");
  expect(await focusedName(page), "Shift+Tab before the first button").toBe(
    "#before-button-group",
  );
}

/**
 * Edge and ring sampling skips points on any other button or inside its
 * outline, such as a neighbor's static usa-focus ring.
 */
const inGroups = {
  from: "#before-button-group",
  neighbors: ".usa-button",
  nameOf,
  noun: "buttons",
};

/**
 * expectFocusRingOnEach over the focusable buttons, Tabbing from the sentinel
 * before the groups. `complete` checks the whole ring, including where it
 * crosses a neighbor.
 */
export const expectFocusRingOnEachFocusableButton = (
  page,
  { complete = false } = {},
) =>
  expectFocusRingOnEach(page, {
    ...inGroups,
    selector: focusableSelector,
    staticRing: ".usa-focus",
    complete,
  });

/** expectTextContrastInStates over the enabled buttons, naming each group. */
export const expectTextContrastInEachState = (page) =>
  expectTextContrastInStates(page, {
    selector: enabledSelector,
    place: placeOf,
    tab: tabToButton,
    noun: "buttons",
  });

/**
 * expectEdgeContrastInStates over the enabled outline buttons, naming each
 * button's group.
 */
export const expectOutlineStrokeInEachState = (page) =>
  expectEdgeContrastInStates(page, {
    selector: `${enabledSelector}.usa-button--outline:not(.usa-button--unstyled)`,
    tab: tabToButton,
    neighbors: ".usa-button",
    nameOf,
    noun: "outline buttons",
  });

/**
 * expectFocusRingContrastOnEach over the focusable buttons, Tabbing from the
 * sentinel before the groups. A point inside another button's box counts as on
 * that button: segments sit 8px apart, exactly the ring's reach, and hit
 * testing rounds the ring line 6px below a segment into the segment under it.
 */
export const expectFocusRingContrastOnEachButton = (page) =>
  expectFocusRingContrastOnEach(page, {
    ...inGroups,
    selector: focusableSelector,
    coverage: "boxes",
  });

/** A button's label color and its fill, composited over the page. */
async function textAndFill(button) {
  const { foreground, fill } = await solidColors(button);
  return { text: foreground, fill };
}

/**
 * In the first group, the filled button is the current segment and the
 * outline buttons are not. Its label or fill differs from each of theirs by
 * at least 3:1 in lightness, so the current segment does not rest on hue
 * alone. Under forced colors the same comparison reads the system colors the
 * browser substituted.
 */
export async function expectCurrentSegmentDiffersInLightness(page) {
  const group = page.locator(".usa-button-group--segmented").first();
  const current = group.locator(
    ":scope > li > .usa-button:not(.usa-button--outline)",
  );
  const others = await group
    .locator(":scope > li > .usa-button.usa-button--outline")
    .all();
  expect(await current.count(), "Filled buttons in the first group").toBe(1);
  expect(others.length, "Outline buttons in the first group").toBeGreaterThan(
    0,
  );
  const currentColors = await textAndFill(current);
  const currentName = await nameOf(current);
  for (const other of others)
    expectDisabledLightnessDifference(currentColors, await textAndFill(other), {
      description: `${currentName} and ${await trimmedText(other)}`,
    });
}

const isUnavailable = (element) =>
  element.matches(':disabled, [aria-disabled="true"]');

/** Label and body colors: the fill, or an outline button's stroke. */
async function textAndBody(page, button) {
  return {
    text: (await solidColors(button)).foreground,
    body: await insideEdgeColor(page, button),
  };
}

/**
 * The same buttons in `enabledVariant` and in `variant`, where some are
 * disabled or aria-disabled. Each of those differs from its enabled self by
 * at least 3:1 in label or body lightness, so the unavailable state does not
 * rest on hue alone.
 */
export async function expectDisabledButtonsDifferInLightness(
  page,
  open,
  { variant, enabledVariant },
) {
  await open(enabledVariant);
  const enabled = [];
  for (const button of await groupButtons(page).all())
    enabled.push(await textAndBody(page, button));
  await open(variant);
  const buttons = await groupButtons(page).all();
  expect(buttons.length, `Buttons in ${variant}`).toBe(enabled.length);
  let compared = 0;
  for (const [index, button] of buttons.entries()) {
    if (!(await button.evaluate(isUnavailable))) continue;
    compared += 1;
    expectDisabledLightnessDifference(
      enabled[index],
      await textAndBody(page, button),
      { description: `${await nameOf(button)}, unavailable and enabled,` },
    );
  }
  expect(compared, `Unavailable buttons in ${variant}`).toBeGreaterThan(0);
}

/**
 * Every button lies inside the viewport, and each label is painted inside its
 * own button, uncovered and unclipped. Segmented neighbors share their 2px
 * stroke by design, so at mobile-lg and wider two buttons may overlap by one
 * stroke plus a pixel of rounding. Below mobile-lg each segment is also a
 * stroke wider than its item and the last one pulls back a whole stroke, so
 * there they may overlap by two strokes plus a pixel of rounding. Any more is
 * an overlap.
 */
export async function expectButtonsFit(page) {
  await expectInsideViewport(page, { selector: ".usa-button" });
  const count = await groupButtons(page).count();
  expect(count, "Buttons").toBeGreaterThan(0);
  for (let index = 1; index <= count; index += 1)
    await expectLabelsFit(page, {
      selector: `:nth-match(.usa-button, ${index})`,
      noun: "Button group",
      count: 1,
    });
  const overlaps = await groupButtons(page).evaluateAll(
    (buttons, { query, wide, narrow }) => {
      const allowance = window.matchMedia(query).matches ? wide : narrow;
      const found = [];
      const boxes = buttons.map((button) => button.getBoundingClientRect());
      for (const [index, box] of boxes.entries())
        for (let next = index + 1; next < boxes.length; next += 1) {
          const other = boxes[next];
          const across =
            Math.min(box.right, other.right) - Math.max(box.left, other.left);
          const down =
            Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top);
          if (Math.min(across, down) > allowance)
            found.push(
              `Buttons ${index + 1} and ${next + 1} overlap by ${Math.round(across)} by ${Math.round(down)}px: ${buttons[index].textContent.trim()}, ${buttons[next].textContent.trim()}`,
            );
        }
      return found;
    },
    // The compiled mobile-lg query, and one or two 2px strokes plus a pixel
    // of rounding.
    { query: "(min-width: 30em)", wide: 3, narrow: 5 },
  );
  expect(overlaps, `Overlaps: ${overlaps.join("; ")}`).toEqual([]);
}

/**
 * With forced colors applied, every enabled button's edge contrasts with the
 * page and its label with its fill, and keyboard focus paints a ring on each
 * focusable button. `complete` checks whole rings, for segments whose
 * neighbors cover two edges.
 */
export async function expectForcedBoundariesAndRings(
  page,
  { complete = false } = {},
) {
  await expectForcedColorsApplied(page);
  const buttons = await page.locator(enabledSelector).all();
  expect(buttons.length, "Enabled buttons").toBeGreaterThan(0);
  for (const button of buttons) {
    const name = await nameOf(button);
    await expectEdgeContrast(page, button, name, { neighbors: ".usa-button" });
    await expectTextContrast(button, {
      state: `forced colors ${await placeOf(button)}`,
    });
  }
  await expectFocusRingOnEachFocusableButton(page, { complete });
}

/**
 * With forced colors applied, the filled current segment still differs from
 * the outline ones by at least 3:1 in label or fill lightness.
 */
export async function expectForcedCurrentSegmentDistinct(page) {
  await expectForcedColorsApplied(page);
  await expectCurrentSegmentDiffersInLightness(page);
}
