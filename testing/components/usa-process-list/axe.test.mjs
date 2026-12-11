import { describe } from "vitest";
import { test } from "#components/usa-process-list/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";

describe("default variant", () => {
  test("[PL-A01] Axe reports no violations", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await expectNoAxeViolations(page);
  });
});

describe("custom-sizing variant", () => {
  test("[PL-A01] Axe reports no violations", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await expectNoAxeViolations(page);
  });
});

describe("no-text variant", () => {
  test("[PL-A01] Axe reports no violations", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("no-text");
    await expectNoAxeViolations(page);
  });
});
