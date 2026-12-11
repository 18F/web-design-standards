import { expect } from "vitest";
import { recordsOf } from "#support/activation.mjs";
import { fontsSettled, nextFrames } from "#support/isolation.mjs";

/**
 * Each story's triggers in page order: the role and name the trigger keeps,
 * and the tooltip text setUpAttributes moves out of its title. The span has
 * no role of its own to keep, so any role that takes its name will do. The
 * no-wrapper list holds the two authored triggers; the unclosed link's
 * reopened copy is a known issue, not a trigger the story means to ship.
 * `imageFilled` marks a trigger whose image fills it, so the pointer on it
 * lands on the image; hovering those shows nothing (see the README).
 */
export const shipped = {
  default: [
    { role: "button", name: "Show on top", tooltip: "Top" },
    { role: "button", name: "Show on right", tooltip: "Right" },
    { role: "button", name: "Show on left", tooltip: "Left" },
    { role: "button", name: "Show on bottom", tooltip: "Bottom" },
  ],
  utility: [
    { role: "button", name: "Show on top", tooltip: "Top" },
    { role: "button", name: "Show on bottom", tooltip: "Bottom" },
    { role: "button", name: "Show on right", tooltip: "Right" },
    { role: "button", name: "Show on left", tooltip: "Left" },
  ],
  "no-wrapper": [
    { role: "button", name: "Show on left", tooltip: "Show on left" },
    { role: "link", name: "Show on bottom", tooltip: "Show on bottom" },
  ],
  "non-button": [
    {
      role: "img",
      name: "Public Icon",
      tooltip: "Public Icon",
      imageFilled: true,
    },
    { role: "link", name: "Link", tooltip: "Link to agency.gov" },
    { name: "Span text", tooltip: "Span tooltip" },
  ],
  test: [
    { role: "link", name: "Facebook", tooltip: "Top", imageFilled: true },
    { role: "link", name: "Twitter", tooltip: "Top", imageFilled: true },
    { role: "link", name: "YouTube", tooltip: "Top", imageFilled: true },
    { role: "link", name: "Instagram", tooltip: "Top", imageFilled: true },
    {
      role: "link",
      name: "RSS Feed",
      tooltip: "A longer Top tooltip that is longer than appx 320px",
      imageFilled: true,
    },
    { role: "button", name: "Show on top", tooltip: "Top" },
    { role: "button", name: "Show on bottom", tooltip: "Bottom" },
    { role: "button", name: "Show on left", tooltip: "Left" },
    {
      role: "button",
      name: "Show on Right",
      tooltip: "A longer Top tooltip that is longer than appx 320px",
    },
  ],
};

/** The indexes of the story's triggers that pointing at can show a tooltip. */
export const hoverableIndexes = (variant) =>
  [...shipped[variant].entries()].flatMap(([index, { imageFilled }]) =>
    imageFilled ? [] : [index],
  );

/**
 * packages/usa-tooltip/src/index.js: showToolTip adds is-visible 20 ms after
 * it sets the tooltip up, so a paused clock must run that long to show it.
 */
export const showDelay = 20;

/**
 * A minute of rest on a paused clock: far past any timer a tooltip could use
 * to hide itself, so one still shown after it waits for the person.
 */
export const lingerTime = 60_000;

/** The triggers the fixture's consumer script has seen clicked, in order. */
export const clicks = recordsOf("tooltipClicks");

export const resetClicks = (page) =>
  page.evaluate(() => {
    window.tooltipClicks = [];
  });

export const example = (page) => page.locator("#tooltip-example");
export const triggers = (page) => page.locator(".usa-tooltip__trigger");
export const triggerAt = (page, index) => triggers(page).nth(index);

/** The tooltip the trigger at `index` names with aria-describedby. */
export async function tooltipAt(page, index) {
  const id = await triggerAt(page, index).getAttribute("aria-describedby");
  expect(id, `Trigger ${index + 1} must name its tooltip`).toBeTruthy();
  return page.locator(`[id="${id}"]`);
}

/**
 * A trigger element's label as a person perceives it, and as the fixture
 * records its clicks: its aria-label, its text or, for an image link, the
 * image's alt text. Runs in the page.
 */
export const perceivedLabel = (element) =>
  element.getAttribute("aria-label") ??
  (element.textContent.trim() || element.querySelector("img")?.alt);

export const labelOf = (trigger) => trigger.evaluate(perceivedLabel);

export const focusedLabel = (page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    return (
      element.getAttribute("aria-label") ??
      (element.textContent.trim() || element.querySelector("img")?.alt || null)
    );
  });

/**
 * Each trigger's tooltip, found through its aria-describedby: `shown` when
 * it renders with some opacity, `exposed` when it is not aria-hidden.
 */
export const tooltipStates = (page) =>
  triggers(page).evaluateAll((elements) =>
    elements.map((trigger) => {
      const tooltip = document.getElementById(
        trigger.getAttribute("aria-describedby"),
      );
      return {
        shown: Boolean(
          tooltip?.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          }),
        ),
        exposed:
          Boolean(tooltip) && tooltip.getAttribute("aria-hidden") !== "true",
      };
    }),
  );

/** The indexes of the triggers whose tooltip is shown. */
async function shownTooltips(page) {
  return (await tooltipStates(page)).flatMap(({ shown }, index) =>
    shown ? [index] : [],
  );
}

/**
 * Waits until exactly the tooltips of the triggers at `indexes` are shown
 * and, when any is, for the font faces their text requests, so callers can
 * measure them.
 */
export async function expectShown(page, indexes, moment) {
  await expect
    .poll(() => shownTooltips(page), { message: `Shown tooltips ${moment}` })
    .toEqual(indexes);
  if (indexes.length) await fontsSettled(page);
}

/** Expects exactly `indexes` shown now, after the page has painted. */
async function expectStillShown(page, indexes, moment) {
  await nextFrames(page);
  expect(await shownTooltips(page), `Shown tooltips ${moment}`).toEqual(
    indexes,
  );
}

/** Moves the real mouse to the page corner, clear of every trigger. */
export async function pointAway(page) {
  await page.mouse.move(1, 1);
  await expectShown(page, [], "with the pointer away");
}

/** Moves the real mouse onto the middle of the trigger at `index`. */
export async function hoverTrigger(page, index) {
  const trigger = triggerAt(page, index);
  await trigger.scrollIntoViewIfNeeded();
  const box = await trigger.boundingBox();
  expect(box, `Trigger ${index + 1} must be rendered`).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

/**
 * Mouse steps per move onto the tooltip, so every point on the way gets a
 * mouse event, as a real pointer crossing the gap would.
 */
const pathSteps = 12;

/**
 * Moves the real mouse in a straight line onto the middle of the shown
 * tooltip of the trigger at `index`.
 */
export async function moveOntoTooltip(page, index) {
  const box = await (await tooltipAt(page, index)).boundingBox();
  expect(box, `Tooltip ${index + 1} must be rendered`).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
    steps: pathSteps,
  });
}

/**
 * Scenario: point at the trigger at `index`, move in a straight line to the
 * middle of its shown tooltip, then to 2px inside each corner in turn.
 * Expected: the tooltip shows and stays shown at every stop, so the pointer
 * can cross to it and rest anywhere on it.
 */
export async function expectHoverable(page, index) {
  const label = await labelOf(triggerAt(page, index));
  await pointAway(page);
  await hoverTrigger(page, index);
  await expectShown(page, [index], `with the pointer on ${label}`);
  await moveOntoTooltip(page, index);
  await expectStillShown(
    page,
    [index],
    `with the pointer on the middle of the ${label} tooltip`,
  );
  const box = await (await tooltipAt(page, index)).boundingBox();
  const corners = {
    "top left": [box.x + 2, box.y + 2],
    "top right": [box.x + box.width - 2, box.y + 2],
    "bottom right": [box.x + box.width - 2, box.y + box.height - 2],
    "bottom left": [box.x + 2, box.y + box.height - 2],
  };
  for (const [corner, [x, y]] of Object.entries(corners)) {
    await page.mouse.move(x, y);
    await expectStillShown(
      page,
      [index],
      `with the pointer on the ${corner} of the ${label} tooltip`,
    );
  }
}
