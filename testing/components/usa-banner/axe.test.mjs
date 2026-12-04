import { describe } from "vitest";
import { test } from "#components/usa-banner/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { openWithKeyboard } from "#components/usa-banner/assertions.mjs";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules with the guidance
 * closed, then again after Tab and Enter open it.
 * Expected: no violations in either state.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsClosedAndOpen(page, options) {
  await expectNoAxeViolations(page, options);
  await openWithKeyboard(page);
  await expectNoAxeViolations(page, options);
}

/**
 * The web component's button names an id no element has, which the
 * semantics relation check owns and reports, so axe skips the rule that
 * flags that reference.
 */
const webComponentOptions = { disabledRules: ["aria-valid-attr-value"] };

describe("default variant", () => {
  test("[BN-A01] Axe reports no violations with the guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectNoAxeViolationsClosedAndOpen(page);
  });

  test("[BN-A01-mobile] Axe reports no violations with the mobile guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectNoAxeViolationsClosedAndOpen(page);
  });
});

describe("default-spanish variant", () => {
  test("[BN-A01] Axe reports no violations with the guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectNoAxeViolationsClosedAndOpen(page);
  });
});

describe("mil variant", () => {
  test("[BN-A01] Axe reports no violations with the guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectNoAxeViolationsClosedAndOpen(page);
  });
});

describe("mil-spanish variant", () => {
  test("[BN-A01] Axe reports no violations with the guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectNoAxeViolationsClosedAndOpen(page);
  });
});

describe("consumer web component example", () => {
  test("[BN-A01] Axe reports no violations with the guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectNoAxeViolationsClosedAndOpen(page, webComponentOptions);
  });

  test("[BN-A01-mobile] Axe reports no violations with the mobile guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectNoAxeViolationsClosedAndOpen(page, webComponentOptions);
  });
});

describe("consumer Spanish web component example", () => {
  test("[BN-A01] Axe reports no violations with the guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectNoAxeViolationsClosedAndOpen(page, webComponentOptions);
  });
});

describe("consumer mil web component example", () => {
  test("[BN-A01] Axe reports no violations with the guidance closed or open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectNoAxeViolationsClosedAndOpen(page, webComponentOptions);
  });
});
