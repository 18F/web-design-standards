import { describe } from "vitest";
import { test } from "#components/usa-language-selector/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import {
  mobileViewport,
  openWithKeyboard,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules with the list
 * closed, then again after Tab and Enter open it.
 * Expected: no violations in either state.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsClosedAndOpen(page) {
  await expectNoAxeViolations(page);
  await openWithKeyboard(page);
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[LN-A01] Axe reports no violations", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectNoAxeViolations(page);
  });
});

describe("three-or-more variant", () => {
  test("[LN-A01] Axe reports no violations with the list closed or open", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectNoAxeViolationsClosedAndOpen(page);
  });
});

describe("unstyled variant", () => {
  test("[LN-A01] Axe reports no violations with the list closed or open", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectNoAxeViolationsClosedAndOpen(page);
  });
});

describe("in-header variant", () => {
  test("[LN-A01] Axe reports no violations with the list closed or open", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectNoAxeViolationsClosedAndOpen(page);
  });

  test("[LN-A01-mobile] Axe reports no violations with the mobile list closed or open", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectNoAxeViolationsClosedAndOpen(page);
  });
});
