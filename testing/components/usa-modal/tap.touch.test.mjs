import { describe, expect, test } from "vitest";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-modal/fixture.mjs";
import {
  closeButton,
  comboInput,
  dateButton,
  dateInput,
  expectClosedAt,
  expectOpen,
  footerAction,
  openCount,
  opener,
  overlayPoint,
  waitForPaint,
  wrapper,
} from "#components/usa-modal/dialog.mjs";

/**
 * Device emulation with trusted taps, not physical hardware. Playwright has no
 * touch swipe, so PageDown and PageUp scroll the overlay in both engines.
 */
const withFixturePage = useDeviceBrowser({
  startFixtureServer,
  contextOptions: { reducedMotion: "reduce" },
});

/**
 * Opens a variant on the emulated device, records every touchstart, passes
 * `run` the page and the recorder, and closes the context after `run`.
 */
async function withDevicePage(variant, run) {
  await withFixturePage(variant, async (page) =>
    run(page, await recordTouches(page)),
  );
}

async function expectSingleTaps(touches, taps) {
  expect(await touches.events()).toMatchObject(
    Array.from({ length: taps }, () => ({
      type: "touchstart",
      count: 1,
      trusted: true,
    })),
  );
}

async function openByTap(page) {
  expect(await openCount(page)).toBe(0);
  await page.locator(opener).tap();
  await expectOpen(page);
  await waitForPaint(page);
}

/** Where `selector` sits relative to the part of the overlay a person can see. */
const placement = (page, selector) =>
  page.evaluate((target) => {
    const overlay = document.querySelector(".usa-modal-overlay");
    const frame = overlay.getBoundingClientRect();
    return {
      box: document.querySelector(target).getBoundingClientRect().toJSON(),
      top: Math.max(0, frame.top),
      bottom: Math.min(window.innerHeight, frame.bottom),
      left: Math.max(0, frame.left),
      right: Math.min(window.innerWidth, frame.left + overlay.clientWidth),
      scrollTop: overlay.scrollTop,
    };
  }, selector);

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
 * Scrolls the overlay with PageDown or PageUp until `selector` is wholly in
 * view. The overlay hides horizontal overflow, so the target must also fit
 * across it. Locator taps would auto-scroll and hide an unreachable target.
 */
async function scrollIntoReach(page, selector) {
  for (let step = 0; step < 20; step += 1) {
    const { box, ...frame } = await placement(page, selector);
    expect(
      box.width * box.height,
      `${selector} must be rendered`,
    ).toBeGreaterThan(0);
    expect(
      box.left >= frame.left - 1 && box.right <= frame.right + 1,
      `${selector} must fit horizontally inside the overlay`,
    ).toBe(true);
    if (box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1) return;
    const key = box.top < frame.top ? "PageUp" : "PageDown";
    await page.keyboard.press(key);
    expect(
      await scrollSettled(page, frame.scrollTop),
      `${key} must scroll the overlay toward ${selector}`,
    ).toBe(true);
  }
  throw new Error(`${selector} must be reachable by scrolling the overlay`);
}

const heading = `${wrapper} .usa-modal__heading`;
const description = `${wrapper} .usa-prose > p`;
const choices = [heading, description, footerAction(1), footerAction(2)];
const targets = {
  default: [...choices, closeButton],
  large: [...choices, closeButton],
  "forced-action": choices,
  "nested-form": [
    ...choices,
    `${wrapper} #appointment-date-label-modal`,
    dateInput,
    dateButton,
    `${wrapper} label[for="CB-modal"]`,
    comboInput,
    closeButton,
  ],
};

const dialogText = (page) =>
  page.locator(`${heading}, ${description}`).allInnerTexts();

/**
 * Portrait, then landscape: the dialog stays open with the same heading and
 * description, every text block and control can be scrolled into view, the
 * overlay does not scroll horizontally, and a tap on a footer choice closes
 * it.
 */
async function expectBothOrientations(page, variant, touches) {
  expect(await isOrientation(page, "portrait")).toBe(true);
  await openByTap(page);
  const text = await dialogText(page);
  expect(text.every(Boolean)).toBe(true);
  for (const selector of targets[variant])
    await scrollIntoReach(page, selector);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  expect(await openCount(page)).toBe(1);
  expect(await dialogText(page)).toEqual(text);
  for (const selector of targets[variant])
    await scrollIntoReach(page, selector);
  expect(
    await page
      .locator(".usa-modal-overlay")
      .evaluate((overlay) => overlay.scrollWidth - overlay.clientWidth),
  ).toBeLessThanOrEqual(1);
  await scrollIntoReach(page, footerAction(2));
  await page.locator(footerAction(2)).tap();
  await expectClosedAt(page);
  await expectSingleTaps(touches, 2);
}

describe("default variant", () => {
  /**
   * Scenario: open the dialog by tap in portrait, rotate to landscape and
   * close it by tap.
   * Expected: the dialog stays open with the same heading and description,
   * every text block and control can be scrolled into view without
   * horizontal scrolling, and a tap on a footer choice closes it.
   */
  test("[MD-T01] The dialog keeps its content and a tappable exit in portrait and landscape", async () => {
    await withDevicePage("default", (page, touches) =>
      expectBothOrientations(page, "default", touches),
    );
  });

  /**
   * Scenario: open by tap, then tap the close button. Repeat for each footer
   * choice.
   * Expected: each tap is one trusted contact, and every dismissal closes the
   * dialog and returns focus to the opener.
   */
  test("[MD-T02] Single taps open the dialog and close it through the close button or either footer choice", async () => {
    await withDevicePage("default", async (page, touches) => {
      for (const target of [closeButton, footerAction(1), footerAction(2)]) {
        await openByTap(page);
        await scrollIntoReach(page, target);
        await page.locator(target).tap();
        await expectClosedAt(page);
      }
      await expectSingleTaps(touches, 6);
    });
  });

  /**
   * Scenario: open by tap, then tap the overlay outside the dialog.
   * Expected: the overlay receives the tap, the dialog closes and focus
   * returns to the opener.
   */
  test("[MD-T02] Single taps open the dialog and close it through the overlay", async () => {
    await withDevicePage("default", async (page, touches) => {
      await openByTap(page);
      const point = await overlayPoint(page);
      expect(
        await page.evaluate(
          ({ x, y }) =>
            document
              .elementFromPoint(x, y)
              .classList.contains("usa-modal-overlay"),
          point,
        ),
      ).toBe(true);
      await page.touchscreen.tap(point.x, point.y);
      await expectClosedAt(page);
      await expectSingleTaps(touches, 2);
    });
  });
});

describe("large variant", () => {
  /**
   * Scenario: open the dialog by tap in portrait, rotate to landscape and
   * close it by tap.
   * Expected: the dialog stays open with the same heading and description,
   * every text block and control can be scrolled into view without
   * horizontal scrolling, and a tap on a footer choice closes it.
   */
  test("[MD-T01] The dialog keeps its content and a tappable exit in portrait and landscape", async () => {
    await withDevicePage("large", (page, touches) =>
      expectBothOrientations(page, "large", touches),
    );
  });
});

describe("forced-action variant", () => {
  /**
   * Scenario: open the dialog by tap in portrait, rotate to landscape and
   * close it by tap.
   * Expected: the dialog stays open with the same heading and description,
   * every text block and control can be scrolled into view without
   * horizontal scrolling, and a tap on a footer choice closes it.
   */
  test("[MD-T01] The dialog keeps its content and a tappable exit in portrait and landscape", async () => {
    await withDevicePage("forced-action", (page, touches) =>
      expectBothOrientations(page, "forced-action", touches),
    );
  });

  /**
   * Scenario: open by tap and tap the overlay, then tap a footer choice.
   * Repeat for the other choice.
   * Expected: the overlay tap leaves the dialog open, and the choice closes
   * it and returns focus to the opener. The overlay tap moves focus to the body
   * (browser default), so only the open state is checked after it.
   */
  test("[MD-T02] An overlay tap keeps the dialog open and a single tap on either choice closes it", async () => {
    await withDevicePage("forced-action", async (page, touches) => {
      for (const choice of [footerAction(1), footerAction(2)]) {
        await openByTap(page);
        const point = await overlayPoint(page);
        await page.touchscreen.tap(point.x, point.y);
        expect(await openCount(page)).toBe(1);
        await scrollIntoReach(page, choice);
        await page.locator(choice).tap();
        await expectClosedAt(page);
      }
      await expectSingleTaps(touches, 6);
    });
  });
});

describe("nested-form variant", () => {
  /**
   * Scenario: open the dialog by tap in portrait, rotate to landscape and
   * close it by tap.
   * Expected: the dialog stays open with the same heading and description,
   * every text block and control can be scrolled into view without
   * horizontal scrolling, and a tap on a footer choice closes it.
   */
  test("[MD-T01] The dialog keeps its content and a tappable exit in portrait and landscape", async () => {
    await withDevicePage("nested-form", (page, touches) =>
      expectBothOrientations(page, "nested-form", touches),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: open the default dialog by tap and move the close button past
   * the overlay's right edge.
   * Expected: the reach check fails, because the overlay hides horizontal
   * overflow and the button cannot be scrolled to.
   */
  test(
    "[MD-T01] A control pushed past the overlay edge fails the reach check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await openByTap(page);
        await page.addStyleTag({
          content: `${closeButton}{transform:translateX(100vw)}`,
        });
        await expect(scrollIntoReach(page, closeButton)).rejects.toThrow(
          /fit horizontally/,
        );
      });
    },
  );
});
