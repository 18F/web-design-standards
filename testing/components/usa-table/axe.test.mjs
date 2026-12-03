import { describe } from "vitest";
import { test } from "#components/usa-table/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectKeySortsAscending } from "#components/usa-table/assertions.mjs";

/**
 * Scenario: Tab from the sentinel to the types table's Month sort button and
 * press Enter.
 * Expected: the rows sort by Month, focus stays on the button and axe reports
 * no violations in that state.
 */
async function expectNoAxeViolationsAfterKeyboardSort(page) {
  await expectKeySortsAscending(page, "Enter", "Month");
  await expectNoAxeViolations(page);
}

describe("default variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("default");
    await expectNoAxeViolations(page);
  });
});

describe("borderless variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("borderless");
    await expectNoAxeViolations(page);
  });
});

describe("striped variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("striped");
    await expectNoAxeViolations(page);
  });
});

describe("sticky-header variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("sticky-header");
    await expectNoAxeViolations(page);
  });
});

describe("sortable variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("sortable");
    await expectNoAxeViolations(page);
  });

  test("[TB-A01] Axe reports no violations after the keyboard sorts a column", async ({
    page,
    openTable,
  }) => {
    await openTable("sortable");
    await expectNoAxeViolationsAfterKeyboardSort(page);
  });
});

describe("scrollable variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("scrollable");
    await expectNoAxeViolations(page);
  });
});

describe("scrollable-striped variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("scrollable-striped");
    await expectNoAxeViolations(page);
  });
});

describe("scrollable-compact variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("scrollable-compact");
    await expectNoAxeViolations(page);
  });
});

describe("scrollable-compact-striped variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("scrollable-compact-striped");
    await expectNoAxeViolations(page);
  });
});

describe("stacked variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("stacked");
    await expectNoAxeViolations(page);
  });
});

describe("stacked-borderless variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("stacked-borderless");
    await expectNoAxeViolations(page);
  });
});

describe("stacked-header variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("stacked-header");
    await expectNoAxeViolations(page);
  });
});

describe("stacked-header-borderless variant", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("stacked-header-borderless");
    await expectNoAxeViolations(page);
  });
});

describe("consumer stacked page example", () => {
  test("[TB-A01] Axe reports no violations at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-page");
    await expectNoAxeViolations(page);
  });
});

describe("consumer stacked header page example", () => {
  test("[TB-A01] Axe reports no violations at 320px", async ({
    page,
    openTable,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTable("stacked-header-page");
    await expectNoAxeViolations(page);
  });
});

describe("consumer sortable sticky header example", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("sortable-sticky");
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky links example", () => {
  test("[TB-A01] Axe reports no violations", async ({ page, openTable }) => {
    await openTable("sticky-links");
    await expectNoAxeViolations(page);
  });
});
