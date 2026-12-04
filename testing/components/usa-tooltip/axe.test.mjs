import { describe } from "vitest";
import { test } from "#components/usa-tooltip/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";

describe("default variant", () => {
  test("[TT-A01] Axe reports no violations", async ({ page, openTooltip }) => {
    await openTooltip("default");
    await expectNoAxeViolations(page);
  });
});

describe("utility variant", () => {
  test("[TT-A01] Axe reports no violations", async ({ page, openTooltip }) => {
    await openTooltip("utility");
    await expectNoAxeViolations(page);
  });
});

describe("test pattern", () => {
  test("[TT-A01] Axe reports no violations", async ({ page, openTooltip }) => {
    await openTooltip("test");
    // The pointer target size check covers the footer contact links' known issue.
    await expectNoAxeViolations(page, { disabledRules: ["target-size"] });
  });
});

describe("no-wrapper test pattern", () => {
  test("[TT-A01] Axe reports no violations", async ({ page, openTooltip }) => {
    await openTooltip("no-wrapper");
    await expectNoAxeViolations(page);
  });
});

describe("non-button test pattern", () => {
  test("[TT-A01] Axe reports no violations", async ({ page, openTooltip }) => {
    await openTooltip("non-button");
    await expectNoAxeViolations(page);
  });
});
