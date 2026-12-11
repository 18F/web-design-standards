import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import {
  chooseFiles,
  errorField,
  fileState,
  invalidTypeMessage,
  multiple,
  photo,
  report,
  selectFiles,
  single,
  specific,
} from "#components/usa-file-input/files.mjs";

/** The shown parts of `field`'s form group in DOM order. */
const groupParts = (page, field) =>
  page.locator(`#${field.id}`).evaluate((element) => {
    const group = element.closest(".usa-form-group");
    const parts = [
      group.querySelector(`label[for="${element.id}"]`),
      group.querySelector(".usa-hint"),
      group.querySelector(".usa-error-message"),
      element.closest(".usa-file-input__target"),
    ].filter(Boolean);
    return {
      domOrder: parts.every(
        (part, index) =>
          index === 0 ||
          parts[index - 1].compareDocumentPosition(part) &
            Node.DOCUMENT_POSITION_FOLLOWING,
      ),
      boxes: parts.map((part) => {
        const { x, y, width, height } = part.getBoundingClientRect();
        return { x, y, width, height };
      }),
    };
  });

/**
 * The groups of `fields` come in order, and in each the accessibility tree
 * reads the label, hint and error message, then the input under its current
 * name, while the painted boxes stack label, hint, error message and drop
 * target top to bottom in DOM order.
 */
async function expectReadingOrderMatchesLayout(page, fields) {
  const names = [];
  for (const field of fields) names.push((await fileState(page, field)).name);
  await expectAriaOrder(
    page.locator("main"),
    fields.flatMap((field, index) => [
      field.label,
      ...[field.hint, field.error].filter(Boolean),
      `button "${names[index]}"`,
    ]),
  );
  for (const field of fields) {
    const { domOrder, boxes } = await groupParts(page, field);
    expect(domOrder).toBe(true);
    expect(boxes).toHaveLength(
      2 + [field.hint, field.error].filter(Boolean).length,
    );
    expectFlowOrder(boxes, { description: field.id, stacked: true });
  }
}

describe("default variant", () => {
  test("[FI-O01] Label and input are read in the order they are painted", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectReadingOrderMatchesLayout(page, [single]);
  });
});

describe("multiple variant", () => {
  test("[FI-O01] Label, hint and input are read in the order they are painted after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectReadingOrderMatchesLayout(page, [multiple]);
  });

  /**
   * Scenario: the form group becomes a flex column with the hint ordered
   * last, so it paints below the drop target.
   * Expected: the reading order check rejects a hint painted after the input
   * it precedes in the DOM.
   */
  test(
    "[FI-O01] A hint painted below its input fails the reading order check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("multiple");
      await page.addStyleTag({
        content:
          ".usa-form-group { display: flex; flex-direction: column; } .usa-form-group .usa-hint { order: 1; }",
      });
      await expect(
        expectReadingOrderMatchesLayout(page, [multiple]),
      ).rejects.toThrow(/file-input-multiple: item 3 is not below item 2/);
    },
  );
});

describe("specific variant", () => {
  test("[FI-O01] Label, hint and input are read in the order they are painted after a rejection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await chooseFiles(page, specific, [photo]);
    await expect
      .poll(async () => (await fileState(page, specific)).error)
      .toBe(invalidTypeMessage);
    await expectReadingOrderMatchesLayout(page, [specific]);
  });
});

describe("error variant", () => {
  test("[FI-O01] Label, hint, error message and input are read in the order they are painted", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("error");
    await expectReadingOrderMatchesLayout(page, [errorField]);
  });
});

describe("test pattern", () => {
  test("[FI-O01] Both inputs are read in the order they are painted", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("test");
    await expectReadingOrderMatchesLayout(page, [single, specific]);
  });
});
