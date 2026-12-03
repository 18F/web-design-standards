import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { focusEachTrigger } from "#components/usa-tooltip/assertions.mjs";
import {
  labelOf,
  shipped,
  tooltipAt,
  triggerAt,
} from "#components/usa-tooltip/tooltips.mjs";

/**
 * The reviewed wording of each example: every trigger's visible label, its
 * image's alt text or its aria-label, and the text its tooltip shows once
 * focus reaches it. A link's tooltip is its programmatic context, so the
 * label and tooltip together say where the link goes. This protects the
 * shipped wording; it does not judge arbitrary consumer tooltips.
 */
async function expectShippedWording(page, variant) {
  const entries = shipped[variant];
  for (const [index, { name }] of entries.entries())
    expect(
      await labelOf(triggerAt(page, index)),
      `Trigger ${index + 1} label`,
    ).toBe(name);
  await focusEachTrigger(page, variant, async (index, label) => {
    const tooltip = await tooltipAt(page, index);
    expect(
      normalizeSpace(await tooltip.innerText()),
      `The ${label} tooltip text`,
    ).toBe(entries[index].tooltip);
  });
}

describe("default variant", () => {
  test(
    "[TT-C01] Each trigger and its tooltip carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await expectShippedWording(page, "default");
    },
  );
});

describe("utility variant", () => {
  test(
    "[TT-C01] Each trigger and its tooltip carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTooltip }) => {
      await openTooltip("utility");
      await expectShippedWording(page, "utility");
    },
  );
});

describe("test pattern", () => {
  test(
    "[TT-C01] Each trigger and its tooltip carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTooltip }) => {
      await openTooltip("test");
      await expectShippedWording(page, "test");
    },
  );
});

describe("no-wrapper test pattern", () => {
  test(
    "[TT-C01] Each trigger and its tooltip carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTooltip }) => {
      await openTooltip("no-wrapper");
      await expectShippedWording(page, "no-wrapper");
    },
  );
});

describe("non-button test pattern", () => {
  test(
    "[TT-C01] Each trigger and its tooltip carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openTooltip }) => {
      await openTooltip("non-button");
      await expectShippedWording(page, "non-button");
    },
  );
});
