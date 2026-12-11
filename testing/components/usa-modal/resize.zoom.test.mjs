import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-modal/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { activeMatches, focusedDescription } from "#support/focus.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedModal,
} from "#components/usa-modal/zoom.mjs";
import {
  closeButton,
  comboInput,
  dateButton,
  dateInput,
  expectClosedAt,
  expectOpen,
  footerAction,
  openWithKey,
  tabWithinDialog,
  wrapper,
} from "#components/usa-modal/dialog.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `name` in a fresh browser profile at `factor` browser zoom and closes
 * it after `run`.
 */
async function withZoomedModal(name, factor, run) {
  const zoomed = await openZoomedModal(server.url, { variant: name, factor });
  try {
    await run(zoomed);
  } finally {
    await zoomed.close();
  }
}

/** Where `selector` sits relative to the part of the overlay a person can see. */
const placement = (page, selector) =>
  page.evaluate((target) => {
    const overlay = document.querySelector(".usa-modal-overlay");
    const frame = overlay.getBoundingClientRect();
    const element = document.querySelector(target);
    return {
      box: element.getBoundingClientRect().toJSON(),
      clipped: element.scrollWidth - element.clientWidth,
      top: Math.max(0, frame.top),
      bottom: Math.min(window.innerHeight, frame.bottom),
      left: Math.max(0, frame.left),
      right: Math.min(window.innerWidth, frame.left + overlay.clientWidth),
      scrollTop: overlay.scrollTop,
      width: window.innerWidth,
    };
  }, selector);

/** The overlay hides horizontal overflow, so anything wider than it is lost. */
function expectAcross(selector, { box, clipped, left, right }) {
  expect(
    box.width * box.height,
    `${selector} must be rendered`,
  ).toBeGreaterThan(0);
  expect(
    box.left >= left - 1 && box.right <= right + 1,
    `${selector} must fit horizontally inside the overlay`,
  ).toBe(true);
  expect(clipped, `${selector} must not clip its text`).toBeLessThanOrEqual(1);
}

/** Waits for a scroll away from `start` to finish. False if it never moved. */
const scrollSettled = (page, start) =>
  page.evaluate(async (from) => {
    const overlay = document.querySelector(".usa-modal-overlay");
    const frame = () => new Promise(window.requestAnimationFrame);
    for (let wait = 0; overlay.scrollTop === from && wait < 60; wait += 1)
      await frame();
    let still = 0;
    for (let last; still < 5; last = overlay.scrollTop) {
      await frame();
      still = overlay.scrollTop === last ? still + 1 : 0;
    }
    return overlay.scrollTop !== from;
  }, start);

/**
 * Scrolls the overlay with the mouse wheel until the top edge, then the
 * bottom edge, of `selector` is in view, and checks it fits across. No script
 * scrolls. CDP wheel deltas are divided by tab zoom, so steps are scaled back.
 */
async function expectTextReachable(page, factor, selector) {
  for (const edge of ["top", "bottom"]) {
    for (let step = 0; ; step += 1) {
      const placed = await placement(page, selector);
      expectAcross(selector, placed);
      const y = placed.box[edge];
      if (y >= placed.top - 1 && y <= placed.bottom + 1) break;
      expect(step, `Wheel must reach the ${edge} of ${selector}`).toBeLessThan(
        60,
      );
      const middle = (placed.top + placed.bottom) / 2;
      const distance = y - middle;
      const reach = Math.max(32, (placed.bottom - placed.top) / 3);
      await page.mouse.move(placed.width / 2, middle);
      await page.mouse.wheel(
        0,
        Math.sign(distance) * Math.min(Math.abs(distance), reach) * factor,
      );
      expect(
        await scrollSettled(page, placed.scrollTop),
        `The wheel must scroll the overlay toward ${selector}`,
      ).toBe(true);
    }
  }
}

/**
 * Presses `key`, expects focus on `selector`, and expects the browser to
 * scroll it wholly into view. The overlay scrolls smoothly, so this polls.
 */
async function expectStep(page, key, selector) {
  await page.keyboard.press(key);
  expect(
    await activeMatches(page, selector),
    `${key} must reach ${selector}, not ${await focusedDescription(page)}`,
  ).toBe(true);
  expectAcross(selector, await placement(page, selector));
  await expect
    .poll(
      async () => {
        const { box, top, bottom } = await placement(page, selector);
        return box.top >= top - 1 && box.bottom <= bottom + 1;
      },
      { message: `${selector} must be in view when focused`, timeout: 3000 },
    )
    .toBe(true);
}

/** From the date field: type a date, then pick a combo box option by keyboard. */
async function useNestedControls(page) {
  await page.keyboard.type("06/15/2026");
  expect(await page.locator(dateInput).inputValue()).toBe("06/15/2026");
  await tabWithinDialog(page, comboInput);
  await page.keyboard.type("Box");
  await page.keyboard.press("ArrowDown");
  const option = `${wrapper} .usa-combo-box__list-option--focused`;
  expectAcross(option, await placement(page, option));
  const value = await page.locator(option).getAttribute("data-value");
  expect(value).toBeTruthy();
  await page.keyboard.press("Enter");
  expect(await page.locator(`${wrapper} select`).inputValue()).toBe(value);
  await expectOpen(page);
}

const heading = `${wrapper} .usa-modal__heading`;
const text = [heading, `${wrapper} .usa-prose > p`];
const sections = Array.from({ length: 12 }, (_, index) => [
  `${wrapper} section:nth-of-type(${index + 1}) h3`,
  `${wrapper} section:nth-of-type(${index + 1}) p`,
]).flat();

/**
 * Controls reached with Shift+Tab, then Tab, from the first footer choice. The
 * last one closes the dialog with Enter. None of these walks wraps.
 */
const dismissible = { back: [], forward: [footerAction(2), closeButton] };
const walks = {
  default: dismissible,
  large: dismissible,
  "forced-action": { back: [], forward: [footerAction(2)] },
  "nested-form": {
    back: [comboInput, dateButton, dateInput],
    forward: [footerAction(2), closeButton],
  },
};

/** Neither the overlay nor the dialog scrolls horizontally. */
async function expectReflow(page) {
  for (const selector of [".usa-modal-overlay", ".usa-modal"])
    expect(
      await page.$eval(selector, (node) => node.scrollWidth - node.clientWidth),
      `${selector} must not scroll horizontally`,
    ).toBeLessThanOrEqual(1);
}

/**
 * Opens the dialog from the keyboard, checks reflow when asked, scrolls every
 * text block into view with the wheel, walks every control with Tab, operates
 * the nested widgets, and closes the dialog with Enter.
 */
async function expectUsable(zoomed, factor, variant, blocks, reflow) {
  const { page } = zoomed;
  await expectActualZoom(zoomed, factor);
  await openWithKey(page);
  if (reflow) await expectReflow(page);
  for (const selector of blocks)
    await expectTextReachable(page, factor, selector);
  await tabWithinDialog(page, footerAction(1));
  const { back, forward } = walks[variant];
  for (const selector of back) await expectStep(page, "Shift+Tab", selector);
  if (variant === "nested-form") {
    await useNestedControls(page);
    await tabWithinDialog(page, footerAction(1));
  }
  for (const selector of forward) await expectStep(page, "Tab", selector);
  await page.keyboard.press("Enter");
  await expectClosedAt(page);
  await expectZoomUnchanged(zoomed, factor);
}

const expectShippedUsable = (variant, factor, reflow = false) =>
  withZoomedModal(variant, factor, (zoomed) =>
    expectUsable(zoomed, factor, variant, text, reflow),
  );

describe("default variant", () => {
  /**
   * Scenario: at 125%, 150%, 175% and 200% zoom, open the dialog with Enter,
   * wheel to the heading and description, Tab through every control and
   * close it with Enter.
   * Expected: each text block and control fits across the overlay and comes
   * into view, and closing returns focus to the opener.
   */
  test("[MD-Z01] The dialog keeps its content, controls and exit from 125% to 200% zoom", async () => {
    for (const factor of resizeFactors)
      await expectShippedUsable("default", factor);
  });

  /**
   * Scenario: the same walk at 400% zoom, a 320px wide viewport.
   * Expected: the overlay and dialog have no horizontal overflow, and every
   * text block and control fits across the overlay.
   */
  test("[MD-Z02] The dialog fits and stays usable at 400% zoom", async () => {
    await expectShippedUsable("default", 4, true);
  });
});

describe("large variant", () => {
  /**
   * Scenario: at 125%, 150%, 175% and 200% zoom, open the dialog with Enter,
   * wheel to the heading and description, Tab through every control and
   * close it with Enter.
   * Expected: each text block and control fits across the overlay and comes
   * into view, and closing returns focus to the opener.
   */
  test("[MD-Z01] The dialog keeps its content, controls and exit from 125% to 200% zoom", async () => {
    for (const factor of resizeFactors)
      await expectShippedUsable("large", factor);
  });

  /**
   * Scenario: the same walk at 400% zoom, a 320px wide viewport.
   * Expected: the overlay and dialog have no horizontal overflow, and every
   * text block and control fits across the overlay.
   */
  test("[MD-Z02] The dialog fits and stays usable at 400% zoom", async () => {
    await expectShippedUsable("large", 4, true);
  });
});

describe("forced-action variant", () => {
  /**
   * Scenario: at 125%, 150%, 175% and 200% zoom, open the dialog with Enter,
   * wheel to the heading and description, Tab through every control and
   * close it with Enter.
   * Expected: each text block and control fits across the overlay and comes
   * into view, and closing returns focus to the opener.
   */
  test("[MD-Z01] The dialog keeps its content, controls and exit from 125% to 200% zoom", async () => {
    for (const factor of resizeFactors)
      await expectShippedUsable("forced-action", factor);
  });

  /**
   * Scenario: the same walk at 400% zoom, a 320px wide viewport.
   * Expected: the overlay and dialog have no horizontal overflow, and every
   * text block and control fits across the overlay.
   */
  test("[MD-Z02] The dialog fits and stays usable at 400% zoom", async () => {
    await expectShippedUsable("forced-action", 4, true);
  });
});

describe("nested-form variant", () => {
  /**
   * Scenario: at 125%, 150%, 175% and 200% zoom, open the dialog with Enter,
   * wheel to the heading and description, Tab through every control and
   * close it with Enter.
   * Expected: each text block and control fits across the overlay and comes
   * into view, and closing returns focus to the opener.
   */
  test("[MD-Z01] The dialog keeps its content, controls and exit from 125% to 200% zoom", async () => {
    for (const factor of resizeFactors)
      await expectShippedUsable("nested-form", factor);
  });

  /**
   * Scenario: the same walk at 400% zoom, a 320px wide viewport.
   * Expected: the overlay and dialog have no horizontal overflow, and every
   * text block and control fits across the overlay.
   */
  test("[MD-Z02] The dialog fits and stays usable at 400% zoom", async () => {
    await expectShippedUsable("nested-form", 4, true);
  });
});

const expectLongContent = (factor, reflow) =>
  withZoomedModal("long-content", factor, (zoomed) =>
    expectUsable(zoomed, factor, "default", [...text, ...sections], reflow),
  );

describe("consumer long content example", () => {
  /**
   * Scenario: a consumer dialog with 12 extra sections that starts focus on
   * its heading, at 200% and 400% zoom.
   * Expected: the wheel brings the top and bottom of every section heading
   * and paragraph into view, each fits across, and the dialog closes with
   * Enter on a footer choice.
   */
  test("[MD-Z01] Every section scrolls into view at 200% zoom", async () => {
    await expectLongContent(2, false);
  });

  test("[MD-Z02] Every section fits and scrolls into view at 400% zoom", async () => {
    await expectLongContent(4, true);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 400% zoom, a 320px wide viewport, give the default dialog's
   * heading nowrap and hidden overflow.
   * Expected: the text check fails because the heading is cut off at the
   * overlay edge.
   */
  test(
    "[MD-Z02] Clipped dialog text at 400% zoom fails the reflow check",
    { tags: ["control"] },
    async () => {
      await withZoomedModal("default", 4, async ({ page }) => {
        await openWithKey(page);
        await page.addStyleTag({
          content: `${heading}{white-space:nowrap;overflow:hidden}`,
        });
        await expect(expectTextReachable(page, 4, heading)).rejects.toThrow(
          /fit horizontally|clip its text/,
        );
      });
    },
  );
});
