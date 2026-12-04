import { describe } from "vitest";
import { test, expect } from "#components/usa-form/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  fieldsOf,
  forms,
  multipleLinks,
  submitButton,
  toggleButton,
} from "#components/usa-form/form.mjs";

/** The rendered text of the first element at `selector`, spaces collapsed. */
const shown = async (page, selector) =>
  normalizeSpace(await page.locator(selector).first().innerText());

/**
 * The legends, labels, field hints, instruction and alert of `variant` read
 * exactly as shipped.
 */
async function expectShippedWording(page, variant) {
  const { groups, instruction, alert } = forms[variant];
  expect(
    (await page.locator("#form-example legend").allInnerTexts()).map(
      normalizeSpace,
    ),
    "Legends",
  ).toEqual(groups.map(({ legend }) => legend));
  for (const { id, label, hint } of fieldsOf(variant)) {
    expect(await shown(page, `label[for="${id}"]`), `Label of ${id}`).toBe(
      label,
    );
    if (hint)
      expect(
        await shown(page, `label[for="${id}"] + .usa-hint`),
        `Hint of ${id}`,
      ).toBe(hint);
  }
  if (instruction)
    expect(await shown(page, "#form-example fieldset > p"), "Instruction").toBe(
      instruction,
    );
  if (alert) {
    expect(await shown(page, ".usa-alert__heading"), "Alert heading").toBe(
      alert.heading,
    );
    expect(await shown(page, ".usa-alert__text"), "Alert text").toBe(
      alert.text,
    );
  }
}

/**
 * The show password button says what a press does, before and after a
 * press, and the submit button names the action.
 */
async function expectButtonWording(page, variant) {
  const { toggle, submit } = forms[variant];
  expect(await shown(page, ".usa-show-password"), "Button before a press").toBe(
    toggle.show,
  );
  await toggleButton(page).click();
  expect(await shown(page, ".usa-show-password"), "Button after a press").toBe(
    toggle.hide,
  );
  expect(await submitButton(page).inputValue(), "Submit button").toBe(submit);
}

/** The links read exactly as shipped, in order. */
async function expectLinkWording(page, texts) {
  expect(
    (await page.locator("#form-example a").allInnerTexts()).map(normalizeSpace),
    "Links",
  ).toEqual(texts);
}

describe("mailing address variant", () => {
  test(
    "[FM-C01] The legend, instruction and labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("mailing-address");
      await expectShippedWording(page, "mailing-address");
    },
  );
});

describe("name variant", () => {
  test(
    "[FM-C01] The legends, labels and example hints carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("name");
      await expectShippedWording(page, "name");
    },
  );
});

describe("reset password variant", () => {
  test(
    "[FM-C01] The legends, password rules and labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("reset-password");
      await expectShippedWording(page, "reset-password");
    },
  );

  test(
    "[FM-C02] The show password and submit buttons say what they do",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("reset-password");
      await expectButtonWording(page, "reset-password");
    },
  );
});

describe("sign in variant", () => {
  test(
    "[FM-C01] The legend and labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await expectShippedWording(page, "sign-in");
    },
  );

  test(
    "[FM-C02] The show password and submit buttons say what they do",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await expectButtonWording(page, "sign-in");
    },
  );

  test(
    "[FM-C03] The link names where it goes",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("sign-in");
      await expectLinkWording(page, [forms["sign-in"].link.text]);
    },
  );
});

describe("spanish sign in variant", () => {
  test(
    "[FM-C01] The legend and labels carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-spanish");
      await expectShippedWording(page, "sign-in-spanish");
    },
  );

  test(
    "[FM-C02] The show password and submit buttons say what they do",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-spanish");
      await expectButtonWording(page, "sign-in-spanish");
    },
  );

  test(
    "[FM-C03] The link names where it goes",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-spanish");
      await expectLinkWording(page, [forms["sign-in-spanish"].link.text]);
    },
  );
});

describe("multiple sign in variant", () => {
  test(
    "[FM-C03] Each sign-in option and call to action names where it goes",
    { tags: ["reviewed-copy"] },
    async ({ page, openForm }) => {
      await openForm("sign-in-multiple");
      await expectLinkWording(page, multipleLinks("sign-in-multiple"));
    },
  );
});
