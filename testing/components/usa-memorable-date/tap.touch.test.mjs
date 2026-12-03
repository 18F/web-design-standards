import { describe, expect, test } from "vitest";
import {
  isOrientation,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-memorable-date/fixture.mjs";
import { isFocused } from "#support/focus.mjs";
import { expectTextAndFieldsFit } from "#components/usa-memorable-date/fit.mjs";
import {
  emptyValues,
  fields,
  groupHintId,
  month,
  textFields,
  values,
} from "#components/usa-memorable-date/date.mjs";

const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * On an emulated phone, a tap on each label focuses its field and typing
 * fills the day and year. Legend, hint, labels and fields fit without
 * horizontal scrolling in portrait and after rotating to landscape, and the
 * rotation keeps the values. The month's native picker is not driven: a tap
 * on the label focuses the select without opening it.
 */
async function expectTapTypeAndRotate(page) {
  const entered = {
    ...emptyValues,
    ...Object.fromEntries(textFields.map(({ id, value }) => [id, value])),
  };
  expect(await isOrientation(page, "portrait")).toBe(true);
  for (const field of fields) {
    await page.locator(`label[for="${field.id}"]`).tap();
    expect(
      await isFocused(page.locator(`#${field.id}`)),
      `A tap on the ${field.label} label must focus its field`,
    ).toBe(true);
    if (field !== month) await page.keyboard.type(field.keys);
  }
  expect(await values(page)).toEqual(entered);
  await expectTextAndFieldsFit(page);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectTextAndFieldsFit(page);
  expect(await values(page)).toEqual(entered);
}

describe("default variant", () => {
  test("[MM-T02] A label tap focuses its field, and the entered date fits in portrait and landscape", async () => {
    await withDevicePage("default", expectTapTypeAndRotate);
  });

  /**
   * Scenario: on an emulated phone, the inline group hint becomes a block held
   * to 4px tall with hidden overflow.
   * Expected: the device fit check rejects the clipped hint.
   */
  test(
    "[MM-T02] A clipped group hint fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page.addStyleTag({
          content: `#${groupHintId} { display: block; height: 4px; overflow: hidden; }`,
        });
        await expect(expectTapTypeAndRotate(page)).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
