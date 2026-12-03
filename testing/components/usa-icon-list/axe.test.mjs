import { describe } from "vitest";
import { test } from "#components/usa-icon-list/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";

describe("default variant", () => {
  test("[IL-A01] Axe reports no violations", async ({ page, openIconList }) => {
    await openIconList("default");
    await expectNoAxeViolations(page);
  });
});

describe("custom-rich variant", () => {
  test("[IL-A01] Axe reports no violations", async ({ page, openIconList }) => {
    await openIconList("custom-rich");
    await expectNoAxeViolations(page);
  });
});

describe("custom-size variant", () => {
  test("[IL-A01] Axe reports no violations", async ({ page, openIconList }) => {
    await openIconList("custom-size");
    await expectNoAxeViolations(page);
  });
});

describe("rich variant", () => {
  test("[IL-A01] Axe reports no violations", async ({ page, openIconList }) => {
    await openIconList("rich");
    await expectNoAxeViolations(page);
  });
});

describe("simple variant", () => {
  test("[IL-A01] Axe reports no violations", async ({ page, openIconList }) => {
    await openIconList("simple");
    await expectNoAxeViolations(page);
  });
});
