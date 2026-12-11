import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import { focusEachTrigger } from "#components/usa-tooltip/assertions.mjs";
import { triggerAt } from "#components/usa-tooltip/tooltips.mjs";

/**
 * Scenario: on a 390 by 650px page with a sticky header, Tab from the control
 * before the demo onto each trigger.
 * Expected: each focused trigger scrolls fully into view below the header,
 * and a hit test at its center lands on the trigger, not on the header or on
 * its own shown tooltip.
 */
async function expectEachFocusedTriggerUncovered(page, variant) {
  await focusEachTrigger(page, variant, (index) =>
    expectClearOfStickyHeader(triggerAt(page, index)),
  );
}

describe("default variant", () => {
  test("[TT-V05] Each focused trigger stays visible below the sticky header and its tooltip", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openTooltip("default", { layout: "sticky" });
    await expectEachFocusedTriggerUncovered(page, "default");
  });
});

describe("utility variant", () => {
  test("[TT-V05] Each focused trigger stays visible below the sticky header and its tooltip", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openTooltip("utility", { layout: "sticky" });
    await expectEachFocusedTriggerUncovered(page, "utility");
  });
});

describe("test pattern", () => {
  test("[TT-V05] Each focused trigger stays visible below the sticky header and its tooltip", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openTooltip("test", { layout: "sticky" });
    await expectEachFocusedTriggerUncovered(page, "test");
  });
});

describe("no-wrapper test pattern", () => {
  test("[TT-V05] Each focused trigger stays visible below the sticky header and its tooltip", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openTooltip("no-wrapper", { layout: "sticky" });
    await expectEachFocusedTriggerUncovered(page, "no-wrapper");
  });
});

describe("non-button test pattern", () => {
  test("[TT-V05] Each focused trigger stays visible below the sticky header and its tooltip", async ({
    page,
    openTooltip,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openTooltip("non-button", { layout: "sticky" });
    await expectEachFocusedTriggerUncovered(page, "non-button");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the sticky header grows to the full viewport height.
   * Expected: the sticky header check rejects the first focused trigger.
   */
  test(
    "[TT-V05] A header that fills the viewport fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await page.setViewportSize(stickyViewport);
      await openTooltip("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { min-height: 100vh !important; }",
      });
      await expect(
        expectEachFocusedTriggerUncovered(page, "default"),
      ).rejects.toThrow(/not covered by the sticky header/);
    },
  );

  /**
   * Scenario: the default story's tooltips are pinned over the middle of
   * their triggers.
   * Expected: the hit test lands on the tooltip, so the check rejects the
   * first focused trigger.
   */
  test(
    "[TT-V05] A tooltip painted over its trigger fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await page.setViewportSize(stickyViewport);
      await openTooltip("default", { layout: "sticky" });
      await page.addStyleTag({
        content:
          ".usa-tooltip__body { inset: 0 !important; margin: 0 !important; transform: none !important; }",
      });
      await expect(
        expectEachFocusedTriggerUncovered(page, "default"),
      ).rejects.toThrow(/Show on top must be visible and not covered/);
    },
  );
});
