import { describe } from "vitest";
import { test } from "#components/usa-search/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";

describe("default variant", () => {
  test("[SR-A01] Axe reports no violations", async ({ page, openSearch }) => {
    await openSearch("default");
    await expectNoAxeViolations(page);
  });

  test("[SR-A01-narrow] Axe reports no violations at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("default");
    await expectNoAxeViolations(page);
  });
});

describe("big variant", () => {
  test("[SR-A01] Axe reports no violations", async ({ page, openSearch }) => {
    await openSearch("big");
    await expectNoAxeViolations(page);
  });

  test("[SR-A01-narrow] Axe reports no violations at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("big");
    await expectNoAxeViolations(page);
  });
});

describe("small variant", () => {
  test("[SR-A01] Axe reports no violations", async ({ page, openSearch }) => {
    await openSearch("small");
    await expectNoAxeViolations(page);
  });

  test("[SR-A01-narrow] Axe reports no violations at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("small");
    await expectNoAxeViolations(page);
  });
});

describe("lang-es variant", () => {
  test("[SR-A01] Axe reports no violations", async ({ page, openSearch }) => {
    await openSearch("lang-es");
    await expectNoAxeViolations(page);
  });

  test("[SR-A01-narrow] Axe reports no violations at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("lang-es");
    await expectNoAxeViolations(page);
  });
});

describe("big-lang-es variant", () => {
  test("[SR-A01] Axe reports no violations", async ({ page, openSearch }) => {
    await openSearch("big-lang-es");
    await expectNoAxeViolations(page);
  });

  test("[SR-A01-narrow] Axe reports no violations at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("big-lang-es");
    await expectNoAxeViolations(page);
  });
});

describe("small-lang-es variant", () => {
  test("[SR-A01] Axe reports no violations", async ({ page, openSearch }) => {
    await openSearch("small-lang-es");
    await expectNoAxeViolations(page);
  });

  test("[SR-A01-narrow] Axe reports no violations at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("small-lang-es");
    await expectNoAxeViolations(page);
  });
});
