import { describe } from "vitest";
import { test, expect } from "#components/usa-process-list/browser.mjs";
import {
  expectForcedColorsKeepStepsReadable,
  expectNumbersReadable,
  expectStepTextContrast,
} from "#components/usa-process-list/paint.mjs";

describe("default variant", () => {
  /**
   * Expected: the three titles, three descriptions and three nested items
   * have at least 4.5:1 contrast with the page.
   */
  test("[PL-V01] Step text has at least 4.5:1 contrast with its background", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await expectStepTextContrast(page, { count: 9 });
  });

  /**
   * Expected: each number has at least 4.5:1 contrast with the white fill of
   * its circle and paints inside it.
   */
  test("[PL-V02] Step numbers have at least 4.5:1 contrast with their circles", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await expectNumbersReadable(page);
  });
});

describe("custom-sizing variant", () => {
  test("[PL-V01] Step text has at least 4.5:1 contrast with its background", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await expectStepTextContrast(page, { count: 6 });
  });

  test("[PL-V02] Step numbers have at least 4.5:1 contrast with their circles", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await expectNumbersReadable(page);
  });
});

describe("no-text variant", () => {
  test("[PL-V01] Step titles have at least 4.5:1 contrast with their background", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("no-text");
    await expectStepTextContrast(page, { count: 3 });
  });

  test("[PL-V02] Step numbers have at least 4.5:1 contrast with their circles", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("no-text");
    await expectNumbersReadable(page);
  });
});

describe("default variant in forced colors", () => {
  /**
   * Scenario: emulate forced colors with the light palette.
   * Expected: the numbers keep at least 4.5:1 contrast with the Canvas fill
   * of their circles and stay painted, and the step text keeps at least 4.5:1
   * contrast with the page.
   */
  test(
    "[PL-V03] Forced colors keep step numbers and step text readable",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openProcessList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openProcessList("default");
      await expectForcedColorsKeepStepsReadable(page, 9);
    },
  );
});

describe("custom-sizing variant in forced colors", () => {
  /**
   * Scenario: emulate forced colors with the light palette.
   * Expected: the numbers keep at least 4.5:1 contrast with the Canvas fill
   * of their circles and stay painted, and the step text keeps at least 4.5:1
   * contrast with the page.
   */
  test(
    "[PL-V03] Forced colors keep step numbers and step text readable",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openProcessList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openProcessList("custom-sizing");
      await expectForcedColorsKeepStepsReadable(page, 6);
    },
  );
});

describe("no-text variant in forced colors", () => {
  /**
   * Scenario: emulate forced colors with the light palette.
   * Expected: the numbers keep at least 4.5:1 contrast with the Canvas fill
   * of their circles and stay painted, and the step titles keep at least 4.5:1
   * contrast with the page.
   */
  test(
    "[PL-V03] Forced colors keep step numbers and step titles readable",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openProcessList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openProcessList("no-text");
      await expectForcedColorsKeepStepsReadable(page, 3);
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 */
describe("negative controls", () => {
  /**
   * Scenario: the default descriptions are painted rgb(170, 170, 170).
   * Expected: the text contrast check rejects the pale descriptions.
   */
  test(
    "[PL-V01] A pale step description fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openProcessList }) => {
      await openProcessList("default");
      await page.addStyleTag({
        content:
          ".usa-process-list p { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectStepTextContrast(page, { count: 9 })).rejects.toThrow(
        "must contrast at least 4.5:1 with its background",
      );
    },
  );

  /**
   * Scenario: the default numbers are painted rgb(170, 170, 170).
   * Expected: the number contrast check rejects the first pale number.
   */
  test(
    "[PL-V02] A pale step number fails the number contrast check",
    { tags: ["control"] },
    async ({ page, openProcessList }) => {
      await openProcessList("default");
      await page.addStyleTag({
        content:
          ".usa-process-list__item::before { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectNumbersReadable(page)).rejects.toThrow(
        "(step 1 number) must contrast at least 4.5:1",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and paint the numbers in the Canvas page
   * color, the color of their circles.
   * Expected: the forced-colors check rejects the first invisible number.
   */
  test(
    "[PL-V03] A step number in the page color fails the forced-colors check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openProcessList }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openProcessList("default");
      await page.addStyleTag({
        content:
          ".usa-process-list__item::before { color: Canvas !important; }",
      });
      await expect(
        expectForcedColorsKeepStepsReadable(page, 9),
      ).rejects.toThrow("(step 1 number, forced colors) must contrast");
    },
  );
});
