import { describe, expect, test } from "vitest";
import {
  isOrientation,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { isFocused } from "#support/focus.mjs";
import { startFixtureServer } from "#components/usa-input-prefix-suffix/fixture.mjs";
import {
  card,
  errorCard,
  input,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";
import { expectTextAndFieldFit } from "#components/usa-input-prefix-suffix/fit.mjs";

const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * On an emulated phone, a tap focuses the first field in `fields` and typing
 * fills it. Labels, groups, fields and affixes fit without horizontal
 * scrolling, and the affix stays clear of the typed value, in portrait and
 * after rotating to landscape, and the rotation keeps the value.
 */
async function expectTapTypeAndRotate(page, fields) {
  const [field] = fields;
  const element = input(page, field);
  expect(await isOrientation(page, "portrait")).toBe(true);
  await element.tap();
  expect(await isFocused(element), "The tapped field must have focus").toBe(
    true,
  );
  await page.keyboard.type(field.value);
  expect(await element.inputValue(), `${field.id} value`).toBe(field.value);
  await expectTextAndFieldFit(page, fields);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectTextAndFieldFit(page, fields);
  expect(await element.inputValue(), `${field.id} value after rotating`).toBe(
    field.value,
  );
}

describe("prefix variant", () => {
  test("[PS-T02] A tap focuses the field, and the typed card number fits in portrait and landscape", async () => {
    await withDevicePage("prefix", (page) =>
      expectTapTypeAndRotate(page, [card, errorCard]),
    );
  });
});

describe("suffix variant", () => {
  test("[PS-T02] A tap focuses the field, and the typed weight and suffix fit in portrait and landscape", async () => {
    await withDevicePage("suffix", (page) =>
      expectTapTypeAndRotate(page, [weight]),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the label is held to 4px tall with hidden
   * overflow.
   * Expected: the device fit check rejects the clipped label.
   */
  test(
    "[PS-T02] A clipped label fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("suffix", async (page) => {
        await page.addStyleTag({
          content: ".usa-label { height: 4px; overflow: hidden; }",
        });
        await expect(expectTapTypeAndRotate(page, [weight])).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );

  /**
   * Scenario: on an emulated phone, the suffix is moved to the left edge of
   * the weight field, onto the typed weight.
   * Expected: the device fit check rejects the suffix that overprints the
   * typed text.
   */
  test(
    "[PS-T02] A suffix over the typed text fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("suffix", async (page) => {
        await page.addStyleTag({
          content: ".usa-input-suffix { right: auto; left: 8px; }",
        });
        await expect(expectTapTypeAndRotate(page, [weight])).rejects.toThrow(
          "The suffix must paint after the typed text",
        );
      });
    },
  );
});
