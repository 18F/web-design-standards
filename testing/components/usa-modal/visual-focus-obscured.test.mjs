import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import { activeMatches, focusedDescription } from "#support/focus.mjs";
import {
  closeButton,
  expectOpen,
  footerAction,
  openWithKey,
  waitForPaint,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

const overlay = `${wrapper} .usa-modal-overlay`;
const heading = `${wrapper} .usa-modal__heading`;

/**
 * The overlay scrolls smoothly even with reduced motion. Waits until focus
 * scrolling has stopped moving the focused control.
 */
async function waitForFocusScroll(page) {
  await page.evaluate(async () => {
    let previous;
    for (let frame = 0, stable = 0; frame < 180 && stable < 6; frame += 1) {
      await new Promise(window.requestAnimationFrame);
      const rect = document.activeElement.getBoundingClientRect();
      const current = `${rect.top},${rect.left}`;
      stable = current === previous ? stable + 1 : 0;
      previous = current;
    }
  });
}

/**
 * The focused control must not be entirely hidden by author content. The
 * check hit-tests every pixel of the focused control inside the viewport and
 * passes if any pixel reaches it, so a partial cover still passes. Hit testing
 * sees covers that receive pointer events, as the consumer sticky note does.
 */
async function expectFocusVisible(page) {
  await waitForFocusScroll(page);
  const state = await page.evaluate(() => {
    const focused = document.activeElement;
    const box = focused.getBoundingClientRect();
    const left = Math.max(0, box.left);
    const right = Math.min(window.innerWidth, box.right);
    const top = Math.max(0, box.top);
    const bottom = Math.min(window.innerHeight, box.bottom);
    for (let y = top + 0.5; y < bottom; y += 1)
      for (let x = left + 0.5; x < right; x += 1)
        if (focused.contains(document.elementFromPoint(x, y)))
          return { visible: true };
    const center = document.elementFromPoint(
      (box.left + box.right) / 2,
      (box.top + box.bottom) / 2,
    );
    return {
      visible: false,
      coveredBy: center?.id || center?.className || null,
      box: [box.left, box.top, box.width, box.height].map(Math.round),
    };
  });
  expect(
    state.visible,
    `Focused ${await focusedDescription(page)} must not be entirely hidden: ${JSON.stringify(state)}`,
  ).toBe(true);
}

/**
 * Presses `key` once per selector, expecting focus on each in turn inside the
 * open dialog with part of the focused control visible.
 */
async function walk(page, key, selectors) {
  for (const selector of selectors) {
    await page.keyboard.press(key);
    expect(
      await activeMatches(page, selector),
      `${key} must reach ${selector}, not ${await focusedDescription(page)}`,
    ).toBe(true);
    await expectOpen(page);
    await expectFocusVisible(page);
  }
}

/**
 * Opens a consumer example in a short viewport from the keyboard. The heading
 * has data-focus, so it takes initial focus.
 */
async function openShort(page, openModal, integration) {
  await page.setViewportSize({ width: 390, height: 400 });
  await openModal(integration);
  await openWithKey(page);
  await waitForPaint(page);
  expect(await activeMatches(page, heading)).toBe(true);
  await expectFocusVisible(page);
  expect(
    await page
      .locator(overlay)
      .evaluate((element) => element.scrollHeight > element.clientHeight),
    "The dialog content must overflow the short viewport",
  ).toBe(true);
}

const tabOrder = [
  footerAction(1),
  footerAction(2),
  closeButton,
  footerAction(1),
];
const shiftTabOrder = [
  footerAction(1),
  closeButton,
  footerAction(2),
  footerAction(1),
];

describe("consumer long content example at 390 by 400px", () => {
  /**
   * Scenario: from the initially focused heading, Tab four times: both
   * footer actions, the close button and the wrap to the first action.
   * Expected: focus stays in the dialog and part of each focused control is
   * visible after the overlay scrolls to it.
   */
  test("[MD-V06] Tab keeps each focused control partly visible", async ({
    page,
    openModal,
  }) => {
    await openShort(page, openModal, "long-content");
    await walk(page, "Tab", tabOrder);
  });

  /**
   * Scenario: from the heading, Shift+Tab four times. The focus trap sends
   * Shift+Tab from a non-tabbable start to the first action, then wraps to
   * the close button, the second action and the first action.
   * Expected: focus stays in the dialog and part of each focused control is
   * visible after the overlay scrolls to it.
   */
  test("[MD-V06] Shift+Tab keeps each focused control partly visible", async ({
    page,
    openModal,
  }) => {
    await openShort(page, openModal, "long-content");
    await walk(page, "Shift+Tab", shiftTabOrder);
  });
});

describe("consumer sticky content example at 390 by 400px", () => {
  /**
   * Scenario: the consumer adds an opaque sticky note at the top of the
   * dialog's main content. Tab four times from the heading, ending on the
   * first footer action with the note stuck to the top of the overlay.
   * Expected: no focused control is entirely hidden by the note or by the
   * dialog chrome.
   */
  test("[MD-V06] Tab keeps each focused control partly visible past the sticky note", async ({
    page,
    openModal,
  }) => {
    await openShort(page, openModal, "sticky-content");
    await walk(page, "Tab", tabOrder);
    // Stuck: the note's containing block has scrolled above the note.
    const stuck = await page.evaluate((selector) => {
      const note = document.querySelector("#consumer-sticky-note");
      return (
        document.querySelector(selector).scrollTop > 0 &&
        note.parentElement.getBoundingClientRect().top <
          note.getBoundingClientRect().top - 1
      );
    }, overlay);
    expect(stuck, "The note must be stuck to the top of the overlay").toBe(
      true,
    );
  });

  /**
   * Scenario: with the same sticky note, Shift+Tab four times from the
   * heading.
   * Expected: no focused control is entirely hidden by the note or by the
   * dialog chrome.
   */
  test("[MD-V06] Shift+Tab keeps each focused control partly visible past the sticky note", async ({
    page,
    openModal,
  }) => {
    await openShort(page, openModal, "sticky-content");
    await walk(page, "Shift+Tab", shiftTabOrder);
  });
});

/** Covers the focused control with a fixed white box `fraction` of its width. */
async function cover(page, fraction) {
  await page.evaluate((share) => {
    const rect = document.activeElement.getBoundingClientRect();
    const box = document.body.appendChild(document.createElement("div"));
    box.style.cssText = `position:fixed;z-index:999999;background:white;left:${rect.left}px;top:${rect.top}px;width:${rect.width * share}px;height:${rect.height}px`;
  }, fraction);
}

describe("negative controls", () => {
  /**
   * Scenario: with the first footer action focused in the default dialog,
   * cover it fully with an opaque fixed box.
   * Expected: the visibility check fails with an "entirely hidden" message.
   */
  test(
    "[MD-V06] A fully covered focused control fails the visibility check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openModal("default");
      await openWithKey(page);
      await waitForPaint(page);
      expect(await activeMatches(page, footerAction(1))).toBe(true);
      await cover(page, 1);
      await expect(expectFocusVisible(page)).rejects.toThrow(/entirely hidden/);
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: with the first footer action focused in the default dialog,
   * cover half of its width with an opaque fixed box.
   * Expected: the visibility check passes, because part of the control is
   * still visible.
   */
  test(
    "[MD-V06] A half covered focused control passes the visibility check",
    { tags: ["control"] },
    async ({ page, openModal }) => {
      await openModal("default");
      await openWithKey(page);
      await waitForPaint(page);
      expect(await activeMatches(page, footerAction(1))).toBe(true);
      await cover(page, 0.5);
      await expectFocusVisible(page);
    },
  );
});
