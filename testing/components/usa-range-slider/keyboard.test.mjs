import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
  openTransientWindowOn,
  windowRequests,
} from "#support/context.mjs";
import { expectFocus, expectFocusSequence } from "#support/focus.mjs";
import {
  initialValue,
  maximum,
  recordChanges,
  recordedChanges,
  settledState,
  sliderId,
  sliderLocator,
  sliderState,
  step,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

/**
 * Tab from the sentinel reaches the slider and then the next control;
 * Shift+Tab walks back out the same way.
 */
async function expectTabThroughSlider(page) {
  await page.locator("#before-range-slider").focus();
  await expectFocusSequence(page, "Tab", [sliderId, "after-range-slider"]);
  await expectFocusSequence(page, "Shift+Tab", [
    sliderId,
    "before-range-slider",
  ]);
}

/**
 * Presses each key in `presses` on the focused slider and expects the settled
 * value that follows it, with one change event per press and focus kept.
 */
async function expectKeyValues(page, presses) {
  await tabToSlider(page);
  await recordChanges(page);
  for (const [key, value] of presses) {
    await page.keyboard.press(key);
    expect(await sliderState(page), `State after ${key}`).toEqual(
      settledState(value),
    );
  }
  expect(await recordedChanges(page)).toEqual(
    presses.map(([, value]) => String(value)),
  );
  await expectFocus(page, sliderId);
}

describe("default variant", () => {
  test("[RS-K01] Tab and Shift+Tab move into and out of the slider", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectTabThroughSlider(page);
  });

  /**
   * Keys: ArrowRight and ArrowUp raise, ArrowLeft and ArrowDown lower.
   */
  test("[RS-K02] Arrow keys raise and lower the value by one step", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectKeyValues(page, [
      ["ArrowRight", initialValue + step],
      ["ArrowUp", initialValue + 2 * step],
      ["ArrowLeft", initialValue + step],
      ["ArrowDown", initialValue],
    ]);
  });

  /**
   * The story's range is ten steps, so the browser's larger page increment
   * is one step here.
   */
  test("[RS-K03] PageUp and PageDown raise and lower the value", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectKeyValues(page, [
      ["PageUp", initialValue + step],
      ["PageDown", initialValue],
      ["PageDown", initialValue - step],
    ]);
  });

  test("[RS-K04] End and Home set the maximum and minimum values", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectKeyValues(page, [
      ["End", maximum],
      ["Home", 0],
    ]);
  });

  /**
   * expectNoContextChange checks the URL, document focus and window requests.
   * Its document.hasFocus() check cannot fail under Playwright, which
   * emulates focus per page; the native reader lanes observe real document
   * focus.
   */
  describe("browsing context", () => {
    test("[RS-K07] Focus leaves the page context unchanged", async ({
      page,
      openRangeSlider,
    }) => {
      await observeWindowRequests(page);
      await openRangeSlider();
      await expectNoContextChange(page, () => tabToSlider(page));
      expect(await sliderState(page)).toEqual(settledState(initialValue));
    });

    test("[RS-K08] Changing the value with keys leaves the page context unchanged", async ({
      page,
      openRangeSlider,
    }) => {
      await observeWindowRequests(page);
      await openRangeSlider("review");
      await expectNoContextChange(page, async () => {
        await tabToSlider(page);
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("End");
        await expectFocus(page, sliderId);
      });
      expect(await sliderState(page)).toEqual(settledState(maximum));
      expect(await page.locator("#pledge-review").isVisible()).toBe(false);
      expect(await page.evaluate(() => window.submissions)).toEqual([]);
    });

    /**
     * Scenario: a script opens and immediately closes a window when the
     * slider receives focus; Tab to it.
     * Expected: the window observer counts one request.
     */
    test(
      "[RS-K07] A transient window opened on focus fails the context check",
      { tags: ["control"] },
      async ({ page, openRangeSlider }) => {
        await observeWindowRequests(page);
        await openRangeSlider();
        expect(await windowRequests(page)).toBe(0);
        await openTransientWindowOn(sliderLocator(page), "focus");
        await tabToSlider(page);
        expect(await windowRequests(page)).toBe(1);
      },
    );

    /**
     * Scenario: a script opens and immediately closes a window when the
     * slider value changes; Tab to it and press ArrowRight.
     * Expected: the window observer counts one request.
     */
    test(
      "[RS-K08] A transient window opened on change fails the context check",
      { tags: ["control"] },
      async ({ page, openRangeSlider }) => {
        await observeWindowRequests(page);
        await openRangeSlider();
        await openTransientWindowOn(sliderLocator(page), "change");
        await tabToSlider(page);
        await page.keyboard.press("ArrowRight");
        expect(await windowRequests(page)).toBe(1);
      },
    );
  });
});

describe("disabled variant", () => {
  test("[RS-K05] Tab and Shift+Tab skip the disabled slider", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("disabled");
    await page.locator("#before-range-slider").focus();
    await expectFocusSequence(page, "Tab", ["after-range-slider"]);
    await expectFocusSequence(page, "Shift+Tab", ["before-range-slider"]);
  });
});

describe("aria-disabled variant", () => {
  test("[RS-K06] Tab and Shift+Tab still reach the aria-disabled slider", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("aria-disabled");
    await expectTabThroughSlider(page);
  });
});
