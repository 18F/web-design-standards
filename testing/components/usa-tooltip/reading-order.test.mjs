import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import { tabTo } from "#support/focus.mjs";
import { removeAuthorStyles } from "#support/layout.mjs";
import { expectAriaOrder } from "#support/reading-order.mjs";
import { beforeTooltips } from "#components/usa-tooltip/assertions.mjs";
import {
  example,
  shipped,
  triggerAt,
} from "#components/usa-tooltip/tooltips.mjs";

/** A trigger's line in the accessibility snapshot; the span reads as text. */
const triggerLine = ({ role, name }) => (role ? `${role} "${name}"` : name);

const tooltipLines = (tree) => tree.match(/^\s*- tooltip\b.*$/gm) ?? [];

/**
 * Scenario: remove author CSS and read the accessibility tree, then Tab onto
 * each trigger and read it again.
 * Expected: the triggers read in page order with no tooltip on load; with
 * focus on a trigger, its tooltip alone is read, right after the trigger and
 * before the next one.
 */
async function expectTooltipReadAfterItsTrigger(page, variant) {
  await removeAuthorStyles(page);
  const entries = shipped[variant];
  const lines = entries.map(triggerLine);
  const tree = await expectAriaOrder(example(page), lines);
  expect(tooltipLines(tree), "Tooltips in the tree on load").toEqual([]);
  await beforeTooltips(page).focus();
  for (const [index, { name, tooltip }] of entries.entries()) {
    await tabTo(page, triggerAt(page, index), { limit: 20 });
    const focusedTree = await expectAriaOrder(example(page), [
      lines[index],
      `tooltip "${tooltip}"`,
      ...lines.slice(index + 1, index + 2),
    ]);
    expect(
      tooltipLines(focusedTree),
      `Tooltips in the tree with focus on ${name}`,
    ).toHaveLength(1);
  }
}

describe("default variant", () => {
  test("[TT-O01] Each tooltip reads right after its trigger, and only while shown, without CSS", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectTooltipReadAfterItsTrigger(page, "default");
  });
});

describe("utility variant", () => {
  test("[TT-O01] Each tooltip reads right after its trigger, and only while shown, without CSS", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectTooltipReadAfterItsTrigger(page, "utility");
  });
});

describe("test pattern", () => {
  test("[TT-O01] Each tooltip reads right after its trigger, and only while shown, without CSS", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectTooltipReadAfterItsTrigger(page, "test");
  });
});

describe("non-button test pattern", () => {
  test("[TT-O01] Each tooltip reads right after its trigger, and only while shown, without CSS", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectTooltipReadAfterItsTrigger(page, "non-button");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default story's second tooltip loses its aria-hidden
   * attribute while hidden.
   * Expected: the reading order check rejects the hidden tooltip on load.
   */
  test(
    "[TT-O01] A hidden tooltip exposed in the reading order fails the hidden tooltip check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page
        .locator(".usa-tooltip__body")
        .nth(1)
        .evaluate((tooltip) => tooltip.removeAttribute("aria-hidden"));
      await expect(
        expectTooltipReadAfterItsTrigger(page, "default"),
      ).rejects.toThrow(/Tooltips in the tree on load/);
    },
  );
});
