import { describe, expect, test } from "vitest";
import { isFocused } from "#support/focus.mjs";
import { nextFrames } from "#support/isolation.mjs";
import {
  isOrientation,
  recordTouches,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-validation/fixture.mjs";
import { expectValidationFits } from "#components/usa-validation/fit.mjs";
import {
  code,
  comment,
  expectSubmissions,
  fieldLocator,
  itemsFor,
  statusPause,
  submitButton,
  summaryFor,
  validationState,
} from "#components/usa-validation/validation.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/**
 * Scenario: on an emulated phone, tap the field, type the value that meets
 * every requirement, measure the form in portrait, rotate to landscape and
 * measure it again, then tap the submit button.
 * Expected: the first tap focuses the field and submits nothing; the list and
 * the status follow the value; the form fits in both orientations and the
 * rotation keeps the value and the list; the tap on the button submits the
 * value once.
 */
async function expectTapTypeRotateAndSubmit(page, field) {
  const element = fieldLocator(page, field);
  expect(await isOrientation(page, "portrait"), "Portrait").toBe(true);
  const touches = await recordTouches(page, {
    within: "input, textarea",
    describe: (target) => target.type,
  });
  await element.tap();
  expect(
    await isFocused(element),
    "The field must have focus after the tap",
  ).toBe(true);
  await page.keyboard.type(field.met);
  await expect
    .poll(async () => (await validationState(page, field)).status, {
      timeout: statusPause + 2000,
    })
    .toBe(summaryFor(field, field.met));
  await expectValidationFits(page, field);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape"), "Landscape").toBe(true);
  await expectValidationFits(page, field);
  expect(
    await validationState(page, field),
    "State after rotating to landscape",
  ).toEqual({
    value: field.met,
    items: itemsFor(field, field.met),
    status: summaryFor(field, field.met),
  });
  await expectSubmissions(page, [], "Submissions after the tap on the field");
  await submitButton(page).tap();
  await nextFrames(page);
  await expectSubmissions(
    page,
    [[[field.id, field.met]]],
    "Submissions after the tap on the button",
  );
  expect(
    (await touches.events()).map(({ type, count, trusted, target }) => ({
      type,
      count,
      trusted,
      target,
    })),
    "Touch starts",
  ).toEqual([
    {
      type: "touchstart",
      count: 1,
      trusted: true,
      target: field === code ? "text" : "textarea",
    },
    { type: "touchstart", count: 1, trusted: true, target: "submit" },
  ]);
}

describe("default variant", () => {
  test("[VL-T01] A tap focuses the field and submits once, and the form fits in portrait and landscape", async () => {
    await withDevicePage("default", (page) =>
      expectTapTypeRotateAndSubmit(page, code),
    );
  });
});

describe("textarea variant", () => {
  test("[VL-T01] A tap focuses the field and submits once, and the form fits in portrait and landscape", async () => {
    await withDevicePage("textarea", (page) =>
      expectTapTypeRotateAndSubmit(page, comment),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the code form's submit button also
   * submits its form when a touch starts on it.
   * Expected: the tap check counts two submissions from one tap.
   */
  test(
    "[VL-T01] A button that submits on touch start fails the tap check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await submitButton(page).evaluate((button) =>
          button.addEventListener("touchstart", () =>
            button.form.requestSubmit(),
          ),
        );
        await expect(expectTapTypeRotateAndSubmit(page, code)).rejects.toThrow(
          "Submissions after the tap on the button",
        );
      });
    },
  );

  /**
   * Scenario: on an emulated phone, the code form's requirement items are
   * held to 4px tall with hidden overflow.
   * Expected: the device fit check rejects the clipped requirement text.
   */
  test(
    "[VL-T01] A form with clipped requirement items fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("default", async (page) => {
        await page.addStyleTag({
          content:
            ".usa-checklist__item { height: 4px !important; overflow: hidden !important; }",
        });
        await expect(expectTapTypeRotateAndSubmit(page, code)).rejects.toThrow(
          /Text is clipped by LI: Use at least one uppercase character/,
        );
      });
    },
  );
});
