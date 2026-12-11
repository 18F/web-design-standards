import { describe } from "vitest";
import { test, expect } from "#components/usa-character-count/browser.mjs";
import { expectAriaOrder } from "#support/reading-order.mjs";
import { input, textarea } from "#components/usa-character-count/count.mjs";

/**
 * The input's group comes before the textarea's, and in each the DOM and the
 * accessibility tree read label, hint, field, limit message and count, while
 * the painted boxes stack label, hint, field and count top to bottom.
 */
async function expectReadingOrderMatchesLayout(page) {
  await expectAriaOrder(
    page.locator("#character-count-example"),
    [input, textarea].flatMap((field) => [
      field.label,
      field.hint,
      `textbox "${field.label}"`,
      field.limitMessage,
      `${field.limit} characters allowed`,
    ]),
  );
  for (const field of [input, textarea]) {
    const boxes = await page.locator(`#${field.id}`).evaluate((element) => {
      const root = element.closest(".usa-character-count");
      const parts = [
        document.querySelector(`label[for="${element.id}"]`),
        root.querySelector(".usa-hint:not(.usa-character-count__status)"),
        element,
        root.querySelector(".usa-character-count__status"),
      ];
      return {
        domOrder: parts.every(
          (part, index) =>
            index === 0 ||
            parts[index - 1].compareDocumentPosition(part) &
              Node.DOCUMENT_POSITION_FOLLOWING,
        ),
        rects: parts.map((part) => {
          const { top, bottom } = part.getBoundingClientRect();
          return { top, bottom };
        }),
      };
    });
    expect(boxes.domOrder).toBe(true);
    for (let index = 1; index < boxes.rects.length; index += 1)
      expect(boxes.rects[index].top).toBeGreaterThanOrEqual(
        boxes.rects[index - 1].bottom - 1,
      );
  }
}

describe("default variant", () => {
  test("[CC-O01] Label, hint, field and count are read in the order they are painted", async ({
    page,
    openCharacterCount,
  }) => {
    await openCharacterCount();
    await expectReadingOrderMatchesLayout(page);
  });

  /**
   * Scenario: each form group becomes a flex column with the hint ordered
   * last, so it paints below the field.
   * Expected: the reading order check rejects a hint painted after the field
   * it precedes in the DOM.
   */
  test(
    "[CC-O01] A hint painted below its field fails the reading order check",
    { tags: ["control"] },
    async ({ page, openCharacterCount }) => {
      await openCharacterCount();
      await page.addStyleTag({
        content:
          ".usa-form-group { display: flex; flex-direction: column; } .usa-form-group .usa-hint { order: 1; }",
      });
      await expect(expectReadingOrderMatchesLayout(page)).rejects.toThrow(
        /expected .* to be greater than or equal to/,
      );
    },
  );
});
