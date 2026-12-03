import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { rgb } from "#support/color.mjs";
import { isFocused } from "#support/focus.mjs";
import { openRightToLeft } from "#support/forms.mjs";
import {
  expectClearOfStickyHeader,
  narrowViewport,
  stickyViewport,
} from "#support/layout.mjs";
import { capture, expectPaintedFocus, focusCrop } from "#support/pixels.mjs";
import { gridColumns } from "#components/usa-checkbox/fit.mjs";
import { tabToCheckbox } from "#components/usa-checkbox/paint.mjs";

/**
 * Tabs through the enabled choices of the consumer sticky header layout and
 * expects each focused label below the header and not covered by it.
 */
async function expectFocusedChoicesClearOfStickyHeader(page) {
  await page.keyboard.press("Tab");
  for (const value of [
    "sojourner-truth",
    "frederick-douglass",
    "booker-t-washington",
  ]) {
    await page.keyboard.press("Tab");
    const input = page.locator(`input[value="${value}"]`);
    expect(await isFocused(input)).toBe(true);
    await expectClearOfStickyHeader(input, { target: "label", hit: "start" });
  }
}

/**
 * Tabs to each grid checkbox and expects a complete ring that no neighboring
 * column covers.
 */
async function expectEachGridCheckboxPaintsFocus(page) {
  const inputs = page.locator(".grid-row .usa-checkbox__input");
  expect(await inputs.count()).toBe(4);
  for (const input of await inputs.all()) {
    const id = await input.getAttribute("id");
    const label = page.locator(`label[for="${id}"]`);
    await tabToCheckbox(page, `#${id}`);
    const clip = await focusCrop(label);
    const color = await label.evaluate(
      (element) => getComputedStyle(element, "::before").outlineColor,
    );
    const focused = await capture(page, clip);
    // Blurring keeps the scroll position that keyboard focus produced.
    await input.evaluate((element) => element.blur());
    expect(await focusCrop(label)).toEqual(clip);
    expectPaintedFocus(await capture(page, clip), focused, rgb(color));
  }
}

/**
 * Tabs from the sentinel through each enabled checkbox. Each focused label
 * must stay in the viewport without scrolling the page horizontally and must
 * gain a painted focus ring.
 */
async function expectFocusRingInViewOnEachEnabledCheckbox(page) {
  const inputs = page.locator(".usa-checkbox__input");
  const labels = page.locator(".usa-checkbox__label");
  const enabled = await inputs.evaluateAll((elements) =>
    elements.flatMap((element, index) => (element.disabled ? [] : [index])),
  );
  expect(enabled.length).toBeGreaterThan(0);
  await page.locator("#before-checkbox").focus();
  for (const index of enabled) {
    const label = labels.nth(index);
    const clip = await focusCrop(label);
    const before = await capture(page, clip);
    await page.keyboard.press("Tab");
    expect(
      await isFocused(inputs.nth(index)),
      `Keyboard focus must reach enabled checkbox ${index + 1}`,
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
      `Focusing checkbox ${index + 1} must not scroll the page horizontally`,
    ).toBe(0);
    expect(
      view.left >= 0 && view.right <= view.width,
      `Focused checkbox ${index + 1} label must stay inside the viewport`,
    ).toBe(true);
    const color = await label.evaluate(
      (element) => getComputedStyle(element, "::before").outlineColor,
    );
    expect(await focusCrop(label)).toEqual(clip);
    expectPaintedFocus(before, await capture(page, clip), rgb(color));
  }
}

describe("default variant", () => {
  /**
   * Scenario: at 320px, move every checkbox input 999em past the right edge,
   * where a left-to-right page can scroll to it, then Tab through the group.
   * Expected: the in-view check reports that focus scrolled the page
   * horizontally.
   */
  test(
    "[CB-V18] Focus that scrolls the page horizontally fails the in-view check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await page.setViewportSize(narrowViewport);
      await openCheckbox("default");
      await page.addStyleTag({
        content:
          ".usa-checkbox__input { left: auto !important; right: -999em !important; }",
      });
      await expect(
        expectFocusRingInViewOnEachEnabledCheckbox(page),
      ).rejects.toThrow("must not scroll the page horizontally");
    },
  );
});

describe("consumer sticky header example", () => {
  test("[CB-V10] Focused controls stay visible below the sticky header", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCheckbox("default", { layout: "sticky" });
    await expectFocusedChoicesClearOfStickyHeader(page);
  });
});

describe("consumer sticky header example, tile variant", () => {
  test("[CB-V10] Focused controls stay visible below the sticky header", async ({
    page,
    openCheckbox,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCheckbox("tile", { layout: "sticky" });
    await expectFocusedChoicesClearOfStickyHeader(page);
  });
});

describe("multi-column test pattern", () => {
  test("[CB-V11] Keyboard focus paints a complete ring on each grid checkbox at 1280px", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("multi-column");
    expect(await gridColumns(page)).toBe(4);
    await expectEachGridCheckboxPaintsFocus(page);
  });

  /**
   * Scenario: at 320px the grid stacks into one column; Tab to each of its
   * four checkboxes.
   * Expected: every focus ring paints on all four sides, with no part covered
   * by the next stacked checkbox.
   */
  test(
    "[CB-V11] Keyboard focus paints a complete ring on each grid checkbox at 320px",
    { tags: ["CB-GRID-FOCUS-OBSCURED"] },
    async ({ page, openCheckbox }) => {
      await page.setViewportSize(narrowViewport);
      await openCheckbox("multi-column");
      expect(await gridColumns(page)).toBe(1);
      await expectEachGridCheckboxPaintsFocus(page);
    },
  );
});

describe("right-to-left default variant", () => {
  /**
   * Scenario: the shipped checkbox group in a `dir="rtl"` document at 320px;
   * Tab from the sentinel through each enabled checkbox.
   * Expected: the page never scrolls horizontally, each focused label stays
   * inside the viewport, and its focus ring paints.
   */
  test(
    "[CB-V18] Keyboard focus paints a ring on each enabled checkbox in view",
    { tags: ["CB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openCheckbox }) => {
      await openRightToLeft(page, openCheckbox, "default", {
        viewport: narrowViewport,
      });
      await expectFocusRingInViewOnEachEnabledCheckbox(page);
    },
  );
});

describe("right-to-left tile variant", () => {
  /**
   * Scenario: tile checkboxes in a `dir="rtl"` document at 320px; Tab from
   * the sentinel through each enabled checkbox.
   * Expected: the page never scrolls horizontally, each focused tile label
   * stays inside the viewport, and its focus ring paints.
   */
  test(
    "[CB-V18] Keyboard focus paints a ring on each enabled checkbox in view",
    { tags: ["CB-RTL-OFFSCREEN-INPUT"] },
    async ({ page, openCheckbox }) => {
      await openRightToLeft(page, openCheckbox, "tile", {
        viewport: narrowViewport,
      });
      await expectFocusRingInViewOnEachEnabledCheckbox(page);
    },
  );
});
