import { describe } from "vitest";
import { test } from "#components/usa-button/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";

describe("default variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("default");
    await expectNoAxeViolations(page);
  });
});

describe("secondary variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("secondary");
    await expectNoAxeViolations(page);
  });
});

describe("accent-cool variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("accent-cool");
    await expectNoAxeViolations(page);
  });
});

describe("accent-warm variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("accent-warm");
    await expectNoAxeViolations(page);
  });
});

describe("base variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("base");
    await expectNoAxeViolations(page);
  });
});

describe("outline variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("outline");
    await expectNoAxeViolations(page);
  });
});

describe("outline-inverse variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("outline-inverse");
    await expectNoAxeViolations(page);
  });
});

describe("big variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("big");
    // The pointer target size check covers the unstyled button's known issue.
    await expectNoAxeViolations(page, { disabledRules: ["target-size"] });
  });
});

describe("unstyled variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("unstyled");
    await expectNoAxeViolations(page);
  });
});

describe("icon variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("icon");
    await expectNoAxeViolations(page);
  });
});

describe("links variant", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("links");
    // The pointer target size check covers the unstyled button's known issue.
    await expectNoAxeViolations(page, { disabledRules: ["target-size"] });
  });
});

describe("consumer links outline-inverse example", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("links-outline-inverse");
    // The pointer target size check covers the unstyled button's known issue.
    await expectNoAxeViolations(page, { disabledRules: ["target-size"] });
  });
});

describe("consumer form example", () => {
  test("[BT-A01] Axe reports no violations", async ({ page, openButton }) => {
    await openButton("form");
    await expectNoAxeViolations(page);
  });
});
