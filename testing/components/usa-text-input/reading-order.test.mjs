import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  errorInput,
  errorTextarea,
  fillFields,
  input,
  shippedError,
  showcase,
  textarea,
} from "#components/usa-text-input/fields.mjs";

/**
 * The accessibility tree reads each field's label, then its error message
 * when it has one, then the field, field after field, and the DOM and the
 * painted boxes stack in that order top to bottom.
 */
async function expectReadingOrderMatchesLayout(page, fields) {
  await expectAriaOrder(
    page.locator("#text-input-example"),
    fields.flatMap((field) => [
      `text: ${field.label}`,
      `textbox "${field.label}"`,
    ]),
  );
  for (const field of fields.filter(({ errorId }) => errorId))
    await expectAriaOrder(
      page.locator(".usa-form-group").filter({
        has: page.locator(`#${field.id}`),
      }),
      [
        `text: ${field.label}`,
        `alert: ${shippedError}`,
        `textbox "${field.label}"`,
      ],
    );
  const boxes = await page.locator("#text-input-example").evaluate(
    (example, parts) => {
      const elements = parts.flatMap(({ id, errorId }) => [
        example.querySelector(`label[for="${id}"]`),
        ...(errorId ? [example.querySelector(`#${errorId}`)] : []),
        example.querySelector(`#${id}`),
      ]);
      return {
        domOrder: elements.every(
          (element, index) =>
            index === 0 ||
            elements[index - 1].compareDocumentPosition(element) &
              Node.DOCUMENT_POSITION_FOLLOWING,
        ),
        rects: elements.map((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return { x, y, width, height };
        }),
      };
    },
    fields.map(({ id, errorId }) => ({ id, errorId })),
  );
  expect(
    boxes.domOrder,
    "Labels, messages and fields must be in DOM order",
  ).toBe(true);
  expectFlowOrder(boxes.rects, {
    description: "Text input parts",
    stacked: true,
  });
}

describe("default variant", () => {
  test("[TI-O01] Labels and fields are read in the order they are painted", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await fillFields(page);
    await expectReadingOrderMatchesLayout(page, [input, textarea]);
  });
});

describe("error variant", () => {
  test("[TI-O01] Labels, error messages and fields are read in the order they are painted", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await expectReadingOrderMatchesLayout(page, [errorInput, errorTextarea]);
  });
});

describe("showcase variant", () => {
  test("[TI-O01] Labels, error messages and fields are read in the order they are painted", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("showcase");
    await expectReadingOrderMatchesLayout(page, showcase);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: each error form group becomes a flex column with the error
   * message ordered last, so it paints below its field.
   * Expected: the reading order check rejects a message painted after the
   * field it precedes in the DOM.
   */
  test(
    "[TI-O01] An error message painted below its field fails the reading order check",
    { tags: ["control"] },
    async ({ page, openTextInput }) => {
      await openTextInput("error");
      await page.addStyleTag({
        content:
          ".usa-form-group--error { display: flex; flex-direction: column; } .usa-form-group--error .usa-error-message { order: 1; }",
      });
      await expect(
        expectReadingOrderMatchesLayout(page, [errorInput, errorTextarea]),
      ).rejects.toThrow("Text input parts: item 3 is not below item 2");
    },
  );
});
