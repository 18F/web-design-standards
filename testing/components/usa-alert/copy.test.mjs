import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { alerts } from "#components/usa-alert/alerts.mjs";

/** The word each type is known by, as its story's heading spells it. */
const typeWords = {
  emergency: "Emergency",
  error: "Error",
  info: "Informative",
  success: "Success",
  warning: "Warning",
};

/**
 * Scenario: read the alert's type modifier and its heading in the story's
 * literal copy.
 * Expected: the alert has the modifier of its story's type, and its one
 * heading reads the story's title, which opens with the word for that type,
 * so the heading tells the type in words as well as in color.
 */
async function expectHeadingNamesType(page, variant) {
  const { type, title } = alerts[variant];
  expect(
    await page.locator(`.usa-alert.usa-alert--${type}`).count(),
    `Alerts with the ${type} modifier`,
  ).toBe(1);
  const headings = page.locator(".usa-alert__heading");
  expect(await headings.count(), "Alert headings").toBe(1);
  const text = normalizeSpace(await headings.textContent());
  expect(text, "The heading text").toBe(title);
  expect(
    text.split(" ")[0],
    `The heading must name the ${type} type first`,
  ).toBe(typeWords[type]);
}

describe("emergency variant", () => {
  test(
    "[AL-C01] The heading names its alert type first",
    { tags: ["reviewed-copy"] },
    async ({ page, openAlert }) => {
      await openAlert("emergency");
      await expectHeadingNamesType(page, "emergency");
    },
  );
});

describe("error variant", () => {
  test(
    "[AL-C01] The heading names its alert type first",
    { tags: ["reviewed-copy"] },
    async ({ page, openAlert }) => {
      await openAlert("error");
      await expectHeadingNamesType(page, "error");
    },
  );
});

describe("info variant", () => {
  test(
    "[AL-C01] The heading names its alert type first",
    { tags: ["reviewed-copy"] },
    async ({ page, openAlert }) => {
      await openAlert("info");
      await expectHeadingNamesType(page, "info");
    },
  );
});

describe("success variant", () => {
  test(
    "[AL-C01] The heading names its alert type first",
    { tags: ["reviewed-copy"] },
    async ({ page, openAlert }) => {
      await openAlert("success");
      await expectHeadingNamesType(page, "success");
    },
  );
});

describe("warning variant", () => {
  test(
    "[AL-C01] The heading names its alert type first",
    { tags: ["reviewed-copy"] },
    async ({ page, openAlert }) => {
      await openAlert("warning");
      await expectHeadingNamesType(page, "warning");
    },
  );
});
