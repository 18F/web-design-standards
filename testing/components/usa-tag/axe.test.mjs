import { describe } from "vitest";
import { test, expect } from "#components/usa-tag/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { narrowViewport } from "#support/layout.mjs";

describe("default variant", () => {
  test("[TG-A01] Axe reports no violations", async ({ page, openTag }) => {
    await openTag();
    await expectNoAxeViolations(page);
  });

  test("[TG-A01] Axe reports no violations for a long tag at 320px", async ({
    page,
    openTag,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTag("default", { long: "1" });
    await expectNoAxeViolations(page);
  });

  /**
   * Scenario: the tag's background is painted rgb(170, 170, 170) behind its
   * white text.
   * Expected: axe reports the color-contrast rule.
   */
  test(
    "[TG-A01] A pale tag background fails the axe check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openTag();
      await page.addStyleTag({
        content:
          ".usa-tag { background-color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectNoAxeViolations(page)).rejects.toThrow(
        /id: 'color-contrast'/,
      );
    },
  );
});

describe("big variant", () => {
  test("[TG-A01] Axe reports no violations", async ({ page, openTag }) => {
    await openTag("big");
    await expectNoAxeViolations(page);
  });

  test("[TG-A01] Axe reports no violations for a long tag at 320px", async ({
    page,
    openTag,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openTag("big", { long: "1" });
    await expectNoAxeViolations(page);
  });
});
