import { describe } from "vitest";
import { test } from "#components/usa-icon/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";

describe("default variant", () => {
  test("[IC-A01] Axe reports no violations", async ({ page, openIcon }) => {
    await openIcon("default");
    await expectNoAxeViolations(page);
  });
});

describe("sizes variant", () => {
  test("[IC-A01] Axe reports no violations", async ({ page, openIcon }) => {
    await openIcon("sizes");
    await expectNoAxeViolations(page);
  });
});

describe("consumer standalone example", () => {
  test("[IC-A01] Axe reports no violations", async ({ page, openIcon }) => {
    await openIcon("standalone");
    await expectNoAxeViolations(page);
  });
});

describe("consumer controls example", () => {
  test("[IC-A01] Axe reports no violations", async ({ page, openIcon }) => {
    await openIcon("controls");
    await expectNoAxeViolations(page);
  });
});
