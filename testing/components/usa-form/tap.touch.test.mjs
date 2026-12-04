import { describe, expect, test } from "vitest";
import { isFocused } from "#support/focus.mjs";
import {
  isOrientation,
  rotateToLandscape,
  useDeviceBrowser,
} from "#support/touch.mjs";
import { startFixtureServer } from "#components/usa-form/fixture.mjs";
import { expectFormFits } from "#components/usa-form/fit.mjs";
import {
  fieldsOf,
  forms,
  toggleButton,
  toggleState,
} from "#components/usa-form/form.mjs";

/**
 * Emulated Pixel 7 and iPhone 13 viewports and trusted browser tap input are
 * useful browser evidence, not a claim about physical-device behavior.
 */
const withDevicePage = useDeviceBrowser({ startFixtureServer });

/** The value of each field of `variant`. */
const valuesOf = (page, variant) =>
  Promise.all(
    fieldsOf(variant).map(async ({ id }) => [
      id,
      await page.locator(`#${id}`).inputValue(),
    ]),
  );

/**
 * On an emulated phone, a tap on each label focuses its field and typing
 * fills each text field with its sample entry. A select is focused but
 * its native picker is not driven. With a show password button, a tap on it
 * shows every controlled password and names the hide action. Text, fields
 * and buttons fit without horizontal scrolling in portrait and after
 * rotating to landscape, and the rotation keeps the values and the shown
 * passwords.
 */
async function expectTapTypeAndRotate(page, variant) {
  expect(await isOrientation(page, "portrait")).toBe(true);
  for (const field of fieldsOf(variant)) {
    await page.locator(`label[for="${field.id}"]`).tap();
    expect(
      await isFocused(page.locator(`#${field.id}`)),
      `A tap on the ${field.label} label must focus its field`,
    ).toBe(true);
    if (field.role === "textbox") await page.keyboard.type(field.keys);
  }
  const { toggle } = forms[variant];
  if (toggle) await toggleButton(page).tap();
  const entered = await valuesOf(page, variant);
  const shown = toggle && (await toggleState(page));
  if (toggle)
    expect(
      { text: shown.text, types: shown.types },
      "Button and fields after a tap on the show password button",
    ).toEqual({
      text: toggle.hide,
      types: toggle.controls.map(() => "text"),
    });
  expect(
    entered.filter(([, value]) => value === ""),
    "Empty fields after typing",
  ).toEqual(
    fieldsOf(variant)
      .filter(({ role }) => role !== "textbox")
      .map(({ id }) => [id, ""]),
  );
  await expectFormFits(page, variant);
  await rotateToLandscape(page);
  expect(await isOrientation(page, "landscape")).toBe(true);
  await expectFormFits(page, variant);
  expect(await valuesOf(page, variant), "Values after rotating").toEqual(
    entered,
  );
  if (toggle)
    expect(await toggleState(page), "Toggle after rotating").toEqual(shown);
}

describe("mailing address variant", () => {
  test("[FM-T02] A label tap focuses its field, and the entered address fits in portrait and landscape", async () => {
    await withDevicePage("mailing-address", (page) =>
      expectTapTypeAndRotate(page, "mailing-address"),
    );
  });
});

describe("reset password variant", () => {
  test("[FM-T02] Label taps, typing and a tap on the show password button work and fit in both orientations", async () => {
    await withDevicePage("reset-password", (page) =>
      expectTapTypeAndRotate(page, "reset-password"),
    );
  });
});

describe("sign in variant", () => {
  test("[FM-T02] Label taps, typing and a tap on the show password button work and fit in both orientations", async () => {
    await withDevicePage("sign-in", (page) =>
      expectTapTypeAndRotate(page, "sign-in"),
    );
  });
});

describe("negative controls", () => {
  /**
   * Scenario: on an emulated phone, the sign-in legend is held to 10px tall
   * with hidden overflow.
   * Expected: the device fit check rejects the clipped legend.
   */
  test(
    "[FM-T02] A clipped legend fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("sign-in", async (page) => {
        await page.addStyleTag({
          content:
            "#form-example legend { display: block; height: 10px !important; overflow: hidden !important; }",
        });
        await expect(expectTapTypeAndRotate(page, "sign-in")).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );

  /**
   * Scenario: on an emulated phone, touches on the sign-in Password label
   * are cancelled, so the tap never reaches the field.
   * Expected: the device fit check rejects the Password label.
   */
  test(
    "[FM-T02] A label whose taps are cancelled fails the device fit check",
    { tags: ["control"] },
    async () => {
      await withDevicePage("sign-in", async (page) => {
        await page
          .locator('label[for="password-sign-in"]')
          .evaluate((label) =>
            label.addEventListener("click", (event) => event.preventDefault()),
          );
        await expect(expectTapTypeAndRotate(page, "sign-in")).rejects.toThrow(
          "A tap on the Password label must focus its field",
        );
      });
    },
  );
});
