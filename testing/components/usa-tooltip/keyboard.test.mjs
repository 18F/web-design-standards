import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import {
  expectNoContextChange,
  observeWindowRequests,
} from "#support/context.mjs";
import { expectFocus, isFocused, tabTo } from "#support/focus.mjs";
import { pauseClock } from "#support/isolation.mjs";
import {
  beforeTooltips,
  focusEachTrigger,
} from "#components/usa-tooltip/assertions.mjs";
import {
  clicks,
  expectShown,
  focusedLabel,
  lingerTime,
  shipped,
  showDelay,
  triggerAt,
} from "#components/usa-tooltip/tooltips.mjs";

/**
 * Scenario: Tab from the control before the demo to the one after it, then
 * Shift+Tab back.
 * Expected: focus visits every trigger once in document order, the span and
 * icon included, and leaves the demo in both directions.
 */
async function expectTabOrder(page, variant) {
  const labels = shipped[variant].map(({ name }) => name);
  await beforeTooltips(page).focus();
  for (const [index, label] of labels.entries()) {
    await page.keyboard.press("Tab");
    expect(await focusedLabel(page), `Focus after Tab ${index + 1}`).toBe(
      label,
    );
  }
  await page.keyboard.press("Tab");
  await expectFocus(page, "after-tooltip");
  for (const [index, label] of [...labels].reverse().entries()) {
    await page.keyboard.press("Shift+Tab");
    expect(await focusedLabel(page), `Focus after Shift+Tab ${index + 1}`).toBe(
      label,
    );
  }
  await page.keyboard.press("Shift+Tab");
  await expectFocus(page, "before-tooltip");
}

/**
 * Scenario: on a paused clock, Tab onto each trigger, let the page rest a
 * minute, then Tab on.
 * Expected: focus alone shows the trigger's tooltip, which stays shown
 * through the rest and hides only once focus moves to the next control.
 */
async function expectFocusShowsUntilFocusLeaves(page, variant) {
  await beforeTooltips(page).focus();
  for (const index of shipped[variant].keys()) {
    await tabTo(page, triggerAt(page, index), { limit: 20 });
    const label = await focusedLabel(page);
    await page.clock.runFor(showDelay);
    await expectShown(page, [index], `with focus on ${label}`);
    await page.clock.runFor(lingerTime);
    await expectShown(page, [index], `a minute after focus on ${label}`);
  }
  await tabTo(page, "#after-tooltip", { limit: 20 });
  await expectShown(page, [], "with focus after the demo");
}

/**
 * Scenario: Tab onto each trigger and press Escape.
 * Expected: its tooltip hides while focus stays on the trigger, so dismissal
 * needs no focus move.
 * Source: https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus
 */
async function expectEscapeHidesAndKeepsFocus(page, variant) {
  await focusEachTrigger(page, variant, async (index, label) => {
    await page.keyboard.press("Escape");
    await expectShown(page, [], `after Escape on ${label}`);
    expect(
      await isFocused(triggerAt(page, index)),
      `${label} must keep focus after Escape`,
    ).toBe(true);
  });
}

/**
 * Scenario: Tab onto each trigger.
 * Expected: receiving focus shows the tooltip but clicks and navigates
 * nothing and opens no window. Call observeWindowRequests before the fixture
 * loads.
 */
async function expectFocusChangesNothing(page, variant) {
  await expectNoContextChange(page, () =>
    focusEachTrigger(page, variant, async (_, label) => {
      expect(await clicks(page), `Clicks with focus on ${label}`).toEqual([]);
    }),
  );
}

/** Test-only fixture defect: the trigger clicks itself when it gains focus. */
async function clickOnFocus(page, index) {
  await triggerAt(page, index).evaluate((trigger) =>
    trigger.addEventListener("focus", () => trigger.click(), { once: true }),
  );
}

describe("default variant", () => {
  test("[TT-K01] Tab and Shift+Tab visit every trigger in order and leave the demo", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectTabOrder(page, "default");
  });

  test("[TT-K02] Focus shows each tooltip until focus leaves its trigger", async ({
    page,
    openTooltip,
  }) => {
    await pauseClock(page);
    await openTooltip("default");
    await expectFocusShowsUntilFocusLeaves(page, "default");
  });

  test("[TT-K03] Escape hides the tooltip and keeps focus on its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectEscapeHidesAndKeepsFocus(page, "default");
  });

  test("[TT-K04] Focusing a trigger does not click or navigate", async ({
    page,
    openTooltip,
  }) => {
    await observeWindowRequests(page);
    await openTooltip("default");
    await expectFocusChangesNothing(page, "default");
  });

  /**
   * Scenario: the second trigger clicks itself the first time it gains
   * focus.
   * Expected: the change-on-focus check rejects the click once focus reaches
   * the second trigger.
   */
  test(
    "[TT-K04] A trigger that clicks on focus fails the change-on-focus check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await observeWindowRequests(page);
      await openTooltip("default");
      await clickOnFocus(page, 1);
      await expect(expectFocusChangesNothing(page, "default")).rejects.toThrow(
        /Clicks with focus on Show on right/,
      );
    },
  );
});

describe("utility variant", () => {
  test("[TT-K01] Tab and Shift+Tab visit every trigger in order and leave the demo", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectTabOrder(page, "utility");
  });

  test("[TT-K02] Focus shows each tooltip until focus leaves its trigger", async ({
    page,
    openTooltip,
  }) => {
    await pauseClock(page);
    await openTooltip("utility");
    await expectFocusShowsUntilFocusLeaves(page, "utility");
  });

  test("[TT-K03] Escape hides the tooltip and keeps focus on its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectEscapeHidesAndKeepsFocus(page, "utility");
  });

  test("[TT-K04] Focusing a trigger does not click or navigate", async ({
    page,
    openTooltip,
  }) => {
    await observeWindowRequests(page);
    await openTooltip("utility");
    await expectFocusChangesNothing(page, "utility");
  });
});

describe("test pattern", () => {
  test("[TT-K02] Focus shows each tooltip until focus leaves its trigger", async ({
    page,
    openTooltip,
  }) => {
    await pauseClock(page);
    await openTooltip("test");
    await expectFocusShowsUntilFocusLeaves(page, "test");
  });

  test("[TT-K03] Escape hides the tooltip and keeps focus on its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectEscapeHidesAndKeepsFocus(page, "test");
  });

  test("[TT-K04] Focusing a trigger does not click or navigate", async ({
    page,
    openTooltip,
  }) => {
    await observeWindowRequests(page);
    await openTooltip("test");
    await expectFocusChangesNothing(page, "test");
  });
});

describe("no-wrapper test pattern", () => {
  /**
   * Scenario: Tab through the no-wrapper story and back.
   * Expected: focus visits only its button and link triggers between the
   * controls before and after the demo.
   */
  test(
    "[TT-K01] Tab and Shift+Tab visit every trigger in order and leave the demo",
    { tags: ["TT-NO-WRAPPER-LINK-UNCLOSED"] },
    async ({ page, openTooltip }) => {
      await openTooltip("no-wrapper");
      await expectTabOrder(page, "no-wrapper");
    },
  );

  test("[TT-K03] Escape hides the tooltip and keeps focus on its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("no-wrapper");
    await expectEscapeHidesAndKeepsFocus(page, "no-wrapper");
  });
});

describe("non-button test pattern", () => {
  test("[TT-K01] Tab and Shift+Tab visit every trigger in order and leave the demo", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectTabOrder(page, "non-button");
  });

  test("[TT-K02] Focus shows each tooltip until focus leaves its trigger", async ({
    page,
    openTooltip,
  }) => {
    await pauseClock(page);
    await openTooltip("non-button");
    await expectFocusShowsUntilFocusLeaves(page, "non-button");
  });

  test("[TT-K03] Escape hides the tooltip and keeps focus on its trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectEscapeHidesAndKeepsFocus(page, "non-button");
  });

  test("[TT-K04] Focusing a trigger does not click or navigate", async ({
    page,
    openTooltip,
  }) => {
    await observeWindowRequests(page);
    await openTooltip("non-button");
    await expectFocusChangesNothing(page, "non-button");
  });
});
