import { describe } from "vitest";
import { test, expect } from "#components/usa-validation/browser.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import { code, comment } from "#components/usa-validation/validation.mjs";

/**
 * The accessibility tree reads the legend, the requirements heading, each
 * requirement, the label, the field and the submit button in that order, and
 * the painted boxes stack in the same order, top to bottom.
 */
async function expectReadingOrderMatchesLayout(page, field) {
  await expectAriaOrder(page.locator("#validation-example"), [
    `text: ${field.legend}`,
    `heading "${field.heading}"`,
    ...field.requirements.map((requirement) => requirement.text),
    `text: ${field.label}`,
    `textbox "${field.label}"`,
    "button ",
  ]);
  const boxes = await page.locator(`#${field.id}`).evaluate((element) => {
    const fieldset = element.closest("fieldset");
    return [
      fieldset.querySelector("legend"),
      fieldset.querySelector(".usa-alert__heading"),
      ...fieldset.querySelectorAll(".usa-checklist__item"),
      document.querySelector(`label[for="${element.id}"]`),
      element,
      fieldset.querySelector(".usa-button"),
    ].map((part) => {
      const { x, y, width, height } = part.getBoundingClientRect();
      return { x, y, width, height };
    });
  });
  expect(boxes, "Painted parts").toHaveLength(field.requirements.length + 5);
  expectFlowOrder(boxes, { description: "Painted parts", stacked: true });
}

describe("default variant", () => {
  test("[VL-O01] The legend, requirements, label, field and button are read in the order they are painted", async ({
    page,
    openValidation,
  }) => {
    await openValidation("default");
    await expectReadingOrderMatchesLayout(page, code);
  });
});

describe("textarea variant", () => {
  test("[VL-O01] The legend, requirements, label, field and button are read in the order they are painted", async ({
    page,
    openValidation,
  }) => {
    await openValidation("textarea");
    await expectReadingOrderMatchesLayout(page, comment);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the code fieldset becomes a flex column with the submit button
   * ordered first, so it paints above the requirements it follows in the DOM.
   * Expected: the reading order check rejects the button painted out of
   * order.
   */
  test(
    "[VL-O01] A button painted above the requirements fails the reading order check",
    { tags: ["control"] },
    async ({ page, openValidation }) => {
      await openValidation("default");
      await page.addStyleTag({
        content:
          ".usa-fieldset { display: flex; flex-direction: column; } .usa-fieldset .usa-button { order: -1; }",
      });
      await expect(expectReadingOrderMatchesLayout(page, code)).rejects.toThrow(
        /Painted parts: item 7 is not below item 6/,
      );
    },
  );
});
