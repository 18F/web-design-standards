import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { expectFocus, pressTimes } from "#support/focus.mjs";

describe("default variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("default");
    await expectNoAxeViolations(page);
  });

  test("[RB-A02] Axe reports no violations after keyboard selection", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await pressTimes(page, "Tab", 2);
    await page.keyboard.press("ArrowRight");
    await expectFocus(page, "historical-douglass");
    expect(await page.locator("input:checked").count()).toBe(1);
    await expectNoAxeViolations(page);
  });

  /**
   * Scenario: empty the second radio's label.
   * Expected: axe reports the label rule.
   */
  test(
    "[RB-A02] A radio without a name fails the axe check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await page
        .locator('label[for="historical-douglass"]')
        .evaluate((label) => {
          label.textContent = "";
        });
      await expect(expectNoAxeViolations(page)).rejects.toThrow(/id: 'label'/);
    },
  );
});

describe("tile variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("tile");
    await expectNoAxeViolations(page);
  });

  test("[RB-A02] Axe reports no violations after keyboard selection", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await pressTimes(page, "Tab", 2);
    await page.keyboard.press("ArrowRight");
    await expectFocus(page, "historical-douglass-2");
    expect(await page.locator("input:checked").count()).toBe(1);
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("disabled tile variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("disabled-tile");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled tile variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("aria-disabled-tile");
    await expectNoAxeViolations(page);
  });
});

describe("unselected variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("unselected");
    await expectNoAxeViolations(page);
  });
});

describe("unselected tile variant", () => {
  test("[RB-A01] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("unselected-tile");
    await expectNoAxeViolations(page);
  });
});

describe("default and tile examples on one page", () => {
  test("[RB-A03] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("pair");
    await expectNoAxeViolations(page);
  });
});

describe("consumer hint example", () => {
  test("[RB-A02] Axe reports no violations", async ({ page, openRadio }) => {
    await openRadio("hint");
    await expectNoAxeViolations(page);
  });
});

describe("consumer validation example", () => {
  test("[RB-A02] Axe reports no violations before the form is submitted", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation");
    await expectNoAxeViolations(page);
  });

  test("[RB-A02] Axe reports no violations while the error message is shown", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation");
    await page.locator('button[type="submit"]').click();
    expect(await page.locator("#radio-error").isVisible()).toBe(true);
    await expectFocus(page, "historical-truth");
    await expectNoAxeViolations(page);
  });

  test("[RB-A02] Axe reports no violations after the error is corrected", async ({
    page,
    openRadio,
  }) => {
    await openRadio("validation");
    await page.locator('button[type="submit"]').click();
    await page.keyboard.press("Space");
    expect(await page.locator("#radio-error").isVisible()).toBe(false);
    expect(await page.locator("input:checked").count()).toBe(1);
    await expectNoAxeViolations(page);
  });
});

describe("consumer purchase example", () => {
  test("[RB-A02] Axe reports no violations while the purchase review is shown", async ({
    page,
    openRadio,
  }) => {
    await openRadio("transaction");
    await page.locator('button[type="submit"]').click();
    expect(await page.locator("#purchase-review").isVisible()).toBe(true);
    await expectFocus(page, "review-heading");
    await expectNoAxeViolations(page);
  });

  test("[RB-A02] Axe reports no violations after the purchase is confirmed", async ({
    page,
    openRadio,
  }) => {
    await openRadio("transaction");
    await page.locator('button[type="submit"]').click();
    await page.locator("#confirm-purchase").click();
    expect(await page.locator("#purchase-receipt").innerText()).toBe(
      "Purchase confirmed. Sojourner Truth. Total: $10.",
    );
    await expectNoAxeViolations(page);
  });
});

describe("consumer asynchronous status example", () => {
  test("[RB-A02] Axe reports no violations after the status message updates", async ({
    page,
    openRadio,
  }) => {
    await openRadio("status");
    await pressTimes(page, "Tab", 2);
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => page.locator("#radio-status").innerText())
      .toBe("Selection saved: Frederick Douglass.");
    await expectNoAxeViolations(page);
  });
});
