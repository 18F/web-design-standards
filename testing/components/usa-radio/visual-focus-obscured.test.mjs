import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { rgb } from "#support/color.mjs";
import { isFocused, pressTimes } from "#support/focus.mjs";
import { openRightToLeft } from "#support/forms.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  expectCircularFocus,
  indicatorImage,
} from "#components/usa-radio/paint.mjs";
import {
  enabledIndices,
  inputAt,
  labelAt,
} from "#components/usa-radio/example.mjs";

/**
 * Expects the radio with `value` to have focus and its label to be fully in
 * view below the stuck header, with the label itself at its hit point.
 */
async function expectFocusedOptionBelowStickyHeader(page, value) {
  const input = page.locator(`input[value="${value}"]`);
  expect(await isFocused(input)).toBe(true);
  await expectClearOfStickyHeader(input, { target: "label", hit: "start" });
}

/**
 * Tabs into the group, then presses ArrowDown through the remaining enabled
 * radios. Each focused circle stays in the viewport without scrolling the page
 * horizontally and gains a circular focus ring.
 */
async function expectFocusRingInViewOnEachEnabledOption(page) {
  await page.locator("#before-radio").focus();
  for (const index of enabledIndices) {
    const label = labelAt(page, index);
    const before = await indicatorImage(page, label);
    await page.keyboard.press(index === 0 ? "Tab" : "ArrowDown");
    expect(
      await isFocused(inputAt(page, index)),
      `Keyboard focus must reach enabled radio ${index + 1}`,
    ).toBe(true);
    const view = await label.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return {
        scrollX: window.scrollX,
        left: bounds.left,
        right: bounds.right,
        width: document.documentElement.clientWidth,
      };
    });
    expect(
      view.scrollX,
      `Focusing radio ${index + 1} must not scroll the page horizontally`,
    ).toBe(0);
    expect(
      view.left >= 0 && view.right <= view.width,
      `Focused radio ${index + 1} label must stay inside the viewport`,
    ).toBe(true);
    const color = await label.evaluate(
      (element) => getComputedStyle(element, "::before").outlineColor,
    );
    expectCircularFocus(before, await indicatorImage(page, label), rgb(color));
  }
}

describe("default variant", () => {
  /**
   * Scenario: move every input far past the right edge, then Tab into the
   * group.
   * Expected: the in-view check reports that focus scrolls the page
   * horizontally.
   */
  test(
    "[RB-V13] Focus that scrolls the page horizontally fails the in-view check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page.addStyleTag({
        content:
          ".usa-radio__input { left: auto !important; right: -999em !important; }",
      });
      await expect(
        expectFocusRingInViewOnEachEnabledOption(page),
      ).rejects.toThrow("must not scroll the page horizontally");
    },
  );
});

describe("consumer sticky header example", () => {
  test("[RB-V12] Focused controls stay visible below the sticky header", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openRadio("default", { layout: "sticky" });
    await pressTimes(page, "Tab", 2);
    await expectFocusedOptionBelowStickyHeader(page, "sojourner-truth");
    await page.keyboard.press("ArrowRight");
    await expectFocusedOptionBelowStickyHeader(page, "frederick-douglass");
    await page.keyboard.press("ArrowRight");
    await expectFocusedOptionBelowStickyHeader(page, "booker-t-washington");
  });
});

describe("consumer sticky header example, tile variant", () => {
  test("[RB-V12] Focused controls stay visible below the sticky header", async ({
    page,
    openRadio,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openRadio("tile", { layout: "sticky" });
    await pressTimes(page, "Tab", 2);
    await expectFocusedOptionBelowStickyHeader(page, "sojourner-truth");
    await page.keyboard.press("ArrowRight");
    await expectFocusedOptionBelowStickyHeader(page, "frederick-douglass");
    await page.keyboard.press("ArrowRight");
    await expectFocusedOptionBelowStickyHeader(page, "booker-t-washington");
  });
});

describe("right-to-left default variant", () => {
  /**
   * Scenario: default radios in a `dir="rtl"` document; Tab into the group,
   * then ArrowDown through each enabled radio.
   * Expected: the page never scrolls horizontally, each focused label stays
   * inside the viewport, and a circular focus ring paints.
   */
  test(
    "[RB-V13] Keyboard focus paints a ring on each enabled radio in view",
    { tags: ["RB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openRadio }) => {
      await openRightToLeft(page, openRadio, "default");
      await expectFocusRingInViewOnEachEnabledOption(page);
    },
  );
});

describe("right-to-left tile variant", () => {
  /**
   * Scenario: tile radios in a `dir="rtl"` document; Tab into the group, then
   * ArrowDown through each enabled radio.
   * Expected: the page never scrolls horizontally, each focused label stays
   * inside the viewport, and a circular focus ring paints.
   */
  test(
    "[RB-V13] Keyboard focus paints a ring on each enabled radio in view",
    { tags: ["RB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openRadio }) => {
      await openRightToLeft(page, openRadio, "tile");
      await expectFocusRingInViewOnEachEnabledOption(page);
    },
  );
});
