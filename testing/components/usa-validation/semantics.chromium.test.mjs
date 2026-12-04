import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-validation/browser.mjs";
import {
  code,
  comment,
  statusId,
  typeValue,
} from "#components/usa-validation/validation.mjs";

/** The status region is a polite, atomic live region screen readers follow. */
async function expectPoliteAtomicStatus(page, field) {
  expect(
    await axProperties(page, `#${statusId(field)}`),
    "Status live region properties",
  ).toMatchObject({
    ignored: false,
    live: "polite",
    atomic: true,
    relevant: "additions text",
  });
}

/**
 * The screen-reader summary is exposed as a polite, atomic live region before
 * typing, so its first write is announced, and stays one after it.
 */
async function expectStatusLiveBeforeAndAfter(page, field) {
  await expectPoliteAtomicStatus(page, field);
  await typeValue(page, field, field.met);
  await expectPoliteAtomicStatus(page, field);
}

describe("default variant", () => {
  test("[VL-S07] The accessibility tree exposes the status as a polite, atomic live region before and after typing", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectStatusLiveBeforeAndAfter(page, code);
  });
});

describe("textarea variant", () => {
  test("[VL-S07] The accessibility tree exposes the status as a polite, atomic live region before and after typing", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectStatusLiveBeforeAndAfter(page, comment);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the code field's status loses aria-live.
   * Expected: the live region check rejects the status.
   */
  test(
    "[VL-S07] A status without aria-live fails the live region check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page
        .locator(`#${statusId(code)}`)
        .evaluate((status) => status.removeAttribute("aria-live"));
      await expect(expectPoliteAtomicStatus(page, code)).rejects.toThrow(
        /Status live region properties/,
      );
    },
  );

  /**
   * Scenario: the code field's status loses aria-atomic, so a change reads
   * only the changed words.
   * Expected: the live region check rejects the status.
   */
  test(
    "[VL-S07] A status without aria-atomic fails the live region check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page
        .locator(`#${statusId(code)}`)
        .evaluate((status) => status.removeAttribute("aria-atomic"));
      await expect(expectPoliteAtomicStatus(page, code)).rejects.toThrow(
        /Status live region properties/,
      );
    },
  );
});
