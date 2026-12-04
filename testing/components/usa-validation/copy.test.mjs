import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { code, comment } from "#components/usa-validation/validation.mjs";

const textOf = async (locator) => normalizeSpace(await locator.innerText());

/**
 * Scenario: before typing, read the legend, the requirements heading and the
 * field's label.
 * Expected: each is shown and names what the form collects: the legend asks
 * for it, the heading introduces its requirements and the label names the
 * field.
 */
async function expectFormWording(page, field) {
  const parts = [
    ["Legend", page.locator(".usa-legend"), field.legend],
    ["Heading", page.locator(".usa-alert__heading"), field.heading],
    ["Label", page.locator(`label[for="${field.id}"]`), field.label],
  ];
  for (const [name, locator, text] of parts) {
    expect(await locator.isVisible(), `${name} must be visible`).toBe(true);
    expect(await textOf(locator), `${name} text`).toBe(text);
  }
}

/**
 * Scenario: before typing, read each requirement item's text.
 * Expected: each item is shown and says what the value needs, such as an
 * uppercase character or a number, so an unmet requirement says what to add.
 */
async function expectRequirementWording(page, field) {
  const items = page.locator(`#${field.listId} .usa-checklist__item`);
  const texts = (await items.allInnerTexts()).map(normalizeSpace);
  expect(texts, "Requirement texts").toEqual(
    field.requirements.map((requirement) => requirement.text),
  );
  for (const [index, text] of texts.entries())
    expect(
      await items.nth(index).isVisible(),
      `Requirement "${text}" must be visible`,
    ).toBe(true);
}

describe("default variant", () => {
  test(
    "[VL-C01] The legend, heading and label show before typing and name the code",
    { tags: ["reviewed-copy"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await expectFormWording(page, code);
    },
  );

  test(
    "[VL-C02] Each requirement shows before typing and says what the code needs",
    { tags: ["reviewed-copy"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await expectRequirementWording(page, code);
    },
  );
});

describe("textarea variant", () => {
  test(
    "[VL-C01] The legend, heading and label show before typing and name the comment",
    { tags: ["reviewed-copy"] },
    async ({ page, openValidation }) => {
      await openValidation("textarea");
      await expectFormWording(page, comment);
    },
  );

  test(
    "[VL-C02] Each requirement shows before typing and says what the comment needs",
    { tags: ["reviewed-copy"] },
    async ({ page, openValidation }) => {
      await openValidation("textarea");
      await expectRequirementWording(page, comment);
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: a style sheet hides the code form's legend, which keeps its
   * text.
   * Expected: the form wording check rejects the hidden legend.
   */
  test(
    "[VL-C01] A form whose legend is hidden fails the form wording check",
    { tags: ["control", "reviewed-copy"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: ".usa-legend { display: none !important; }",
      });
      await expect(expectFormWording(page, code)).rejects.toThrow(
        "Legend must be visible",
      );
    },
  );

  /**
   * Scenario: a style sheet hides the code form's requirement list, whose
   * items keep their text.
   * Expected: the requirement wording check rejects the hidden first item.
   */
  test(
    "[VL-C02] A requirement list hidden before typing fails the requirement wording check",
    { tags: ["control", "reviewed-copy"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content: ".usa-checklist { display: none !important; }",
      });
      await expect(expectRequirementWording(page, code)).rejects.toThrow(
        'Requirement "Use at least one uppercase character" must be visible',
      );
    },
  );
});
