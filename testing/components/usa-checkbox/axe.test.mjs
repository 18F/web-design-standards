import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { isFocused } from "#support/focus.mjs";
import {
  openPurchaseReview,
  showRequiredError,
} from "#components/usa-checkbox/example.mjs";

/**
 * Tabs to every enabled checkbox, checks each unchecked one with Space and
 * leaves focus on the last one, so axe evaluates the checked and focused
 * states instead of the initial page.
 */
async function checkEveryEnabledCheckboxByKeyboard(page) {
  await page.locator("#before-checkbox").focus();
  const inputs = page.locator('input[type="checkbox"]:not(:disabled)');
  const count = await inputs.count();
  expect(count).toBeGreaterThan(0);
  for (const input of await inputs.all()) {
    await page.keyboard.press("Tab");
    expect(await isFocused(input)).toBe(true);
    if (!(await input.isChecked())) await page.keyboard.press("Space");
    expect(await input.isChecked()).toBe(true);
  }
  expect(await page.locator("input:checked:not(:disabled)").count()).toBe(
    count,
  );
}

/**
 * Selects Frederick Douglass in the status example and waits for the message.
 */
async function updateSelectionStatus(page) {
  await page.locator('label[for="check-historical-douglass"]').click();
  expect(await page.locator("#check-historical-douglass").isChecked()).toBe(
    true,
  );
  await expect
    .poll(() => page.getByRole("status").innerText())
    .toBe("Selection saved: Frederick Douglass selected.");
}

describe("default variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("default");
    await expectNoAxeViolations(page);
  });

  test("[CB-A02] Axe reports no violations after every enabled checkbox is checked by keyboard", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await checkEveryEnabledCheckboxByKeyboard(page);
    await expectNoAxeViolations(page);
  });
});

describe("tile variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("tile");
    await expectNoAxeViolations(page);
  });

  test("[CB-A02] Axe reports no violations after every enabled checkbox is checked by keyboard", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await checkEveryEnabledCheckboxByKeyboard(page);
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("disabled tile variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("disabled-tile");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled tile variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("aria-disabled-tile");
    await expectNoAxeViolations(page);
  });
});

describe("indeterminate variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("indeterminate");
    await expectNoAxeViolations(page);
  });
});

describe("indeterminate tile variant", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("indeterminate-tile");
    await expectNoAxeViolations(page);
  });
});

describe("test pattern", () => {
  test("[CB-A01] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("test");
    await expectNoAxeViolations(page);
  });
});

describe("default and tile examples on one page", () => {
  test("[CB-A03] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("pair");
    await expectNoAxeViolations(page);
  });
});

describe("consumer repeated group example", () => {
  test("[CB-A03] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("repeated");
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[CB-A02] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("default", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example, tile variant", () => {
  test("[CB-A02] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("tile", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer card example", () => {
  test("[CB-A02] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("default", { layout: "card" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer card example, tile variant", () => {
  test("[CB-A02] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("tile", { layout: "card" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer hint example", () => {
  test("[CB-A02] Axe reports no violations", async ({ page, openCheckbox }) => {
    await openCheckbox("hint");
    await expectNoAxeViolations(page);
  });
});

describe("consumer validation example", () => {
  test("[CB-A02] Axe reports no violations before the form is submitted", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("validation");
    await expectNoAxeViolations(page);
  });

  test("[CB-A02] Axe reports no violations while the error message is shown", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("validation");
    await showRequiredError(page);
    await expectNoAxeViolations(page);
  });
});

describe("consumer purchase example", () => {
  test("[CB-A02] Axe reports no violations before and during purchase review", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("transaction");
    await expectNoAxeViolations(page);
    await openPurchaseReview(page);
    await expectNoAxeViolations(page);
  });
});

describe("consumer asynchronous status example", () => {
  test("[CB-A02] Axe reports no violations after the status message updates", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("status");
    await updateSelectionStatus(page);
    await expectNoAxeViolations(page);
  });
});
