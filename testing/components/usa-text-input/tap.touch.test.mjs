import { describe, expect, test } from "vitest";
import {
  isOrientation,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-text-input/fixture.mjs";
import { isFocused } from "#support/focus.mjs";
import { expectTextAndFieldsFit } from "#components/usa-text-input/fit.mjs";
import {
  errorInput,
  errorTextarea,
  input,
  textarea,
} from "#components/usa-text-input/fields.mjs";

const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * On an emulated phone, a tap focuses each of `fields` and typing fills it.
 * Labels, any error messages, the typed text and fields fit without
 * horizontal scrolling in portrait and after rotating to landscape, and the
 * rotation keeps the text.
 */
async function expectTapTypeAndRotate(page, fields) {
  expect(
    await isOrientation(page, "portrait"),
    "The page must start in portrait",
  ).toBe(true);
  for (const field of fields) {
    const element = page.locator(`#${field.id}`);
    await element.tap();
    expect(await isFocused(element), `A tap on ${field.id} must focus it`).toBe(
      true,
    );
    await page.keyboard.type(field.text);
  }
  await expectTextAndFieldsFit(page, fields, { typed: true });
  await rotateToLandscape(page);
  expect(
    await isOrientation(page, "landscape"),
    "The page must turn to landscape",
  ).toBe(true);
  await expectTextAndFieldsFit(page, fields, { typed: true });
}

describe("default variant", () => {
  test("[TI-T02] A tap focuses each field, and the typed text fits in portrait and landscape", async () => {
    await withDevicePage("default", (page) =>
      expectTapTypeAndRotate(page, [input, textarea]),
    );
  });
});

describe("error variant", () => {
  test("[TI-T02] A tap focuses each field, and the typed text and error messages fit in portrait and landscape", async () => {
    await withDevicePage("error", (page) =>
      expectTapTypeAndRotate(page, [errorInput, errorTextarea]),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, each label is held to 4px tall with hidden
   * overflow.
   * Expected: the device fit check rejects the clipped label.
   */
  test(
    "[TI-T02] A clipped label fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page.addStyleTag({
          content: ".usa-label { height: 4px; overflow: hidden; }",
        });
        await expect(
          expectTapTypeAndRotate(page, [input, textarea]),
        ).rejects.toThrow(/Text is clipped/);
      });
    },
  );
});
