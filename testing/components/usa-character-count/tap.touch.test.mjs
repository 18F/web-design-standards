import { describe, expect, test } from "vitest";
import {
  isOrientation,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-character-count/fixture.mjs";
import { isFocused } from "#support/focus.mjs";
import { expectTextAndFieldsFit } from "#components/usa-character-count/fit.mjs";
import {
  countState,
  settledStatus,
  text,
  textarea,
} from "#components/usa-character-count/count.mjs";

const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * On an emulated phone, a tap focuses the textarea and typing past the limit
 * updates the count. Label, hint and over-limit count fit without horizontal
 * scrolling in portrait and after rotating to landscape, and the rotation
 * keeps the text and the count.
 */
async function expectTapTypeAndRotate(page) {
  const element = page.locator(`#${textarea.id}`);
  const length = textarea.limit + 2;
  expect(await isOrientation(page, "portrait")).toBe(true);
  await element.tap();
  expect(await isFocused(element)).toBe(true);
  await page.keyboard.type(text(length));
  await expect
    .poll(async () => (await countState(page, textarea)).screenReader, {
      timeout: 3200,
    })
    .toBe(settledStatus(textarea, length));
  expect((await countState(page, textarea)).visible).toBe(
    "2 characters over limit",
  );
  await expectTextAndFieldsFit(page);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectTextAndFieldsFit(page);
  expect(await element.inputValue()).toBe(text(length));
  expect((await countState(page, textarea)).visible).toBe(
    "2 characters over limit",
  );
}

describe("default variant", () => {
  test("[CC-T02] A tap focuses the textarea, and its over-limit count fits in portrait and landscape", async () => {
    await withDevicePage("default", expectTapTypeAndRotate);
  });

  /**
   * Scenario: on an emulated phone, the painted counts are held to 4px tall
   * with hidden overflow.
   * Expected: the device fit check rejects the clipped count.
   */
  test(
    "[CC-T02] A clipped count fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page.addStyleTag({
          content:
            ".usa-character-count__status { height: 4px; overflow: hidden; }",
        });
        await expect(expectTapTypeAndRotate(page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
