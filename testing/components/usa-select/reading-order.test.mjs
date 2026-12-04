import { describe } from "vitest";
import { test, expect } from "#components/usa-select/browser.mjs";
import { expectAriaOrder, expectFlowOrder } from "#support/reading-order.mjs";
import { label, selectLocator } from "#components/usa-select/select.mjs";

/**
 * The accessibility tree reads the label, then the select with `role`, then
 * each of `after`, and the painted boxes follow the same order: each part
 * below or right of the one before it.
 */
async function expectReadingOrderMatchesLayout(page, role, after = []) {
  await expectAriaOrder(page.locator("#select-example"), [
    label,
    `${role} "${label}"`,
    ...after.map(({ text }) => text),
  ]);
  const boxes = [];
  for (const part of [
    page.locator(".usa-label"),
    selectLocator(page),
    ...after.map(({ locator }) => locator(page)),
  ])
    boxes.push(await part.boundingBox());
  expect(boxes).not.toContain(null);
  expectFlowOrder(boxes, { description: "Select parts" });
}

const reviewButton = {
  text: 'button "Review request"',
  locator: (page) =>
    page.getByRole("button", { name: "Review request", exact: true }),
};

describe("default variant", () => {
  test("[SL-O01] Label and select are read in the order they are painted", async ({
    page,
    openSelect,
  }) => {
    await openSelect();
    await expectReadingOrderMatchesLayout(page, "combobox");
  });
});

describe("multiple variant", () => {
  test("[SL-O01] Label and list are read in the order they are painted", async ({
    page,
    openSelect,
  }) => {
    await openSelect("multiple");
    await expectReadingOrderMatchesLayout(page, "listbox");
  });
});

describe("consumer review example", () => {
  test("[SL-O01] Label, select and review button are read in the order they are painted", async ({
    page,
    openSelect,
  }) => {
    await openSelect("review");
    await expectReadingOrderMatchesLayout(page, "combobox", [reviewButton]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the form becomes a column laid out bottom to top, so the label
   * paints below the select it precedes in the DOM.
   * Expected: the reading order check rejects the select painted above its
   * label.
   */
  test(
    "[SL-O01] A label painted below its select fails the reading order check",
    { tags: ["control"] },
    async ({ page, openSelect }) => {
      await openSelect();
      await page.addStyleTag({
        content: ".usa-form { display: flex; flex-direction: column-reverse; }",
      });
      await expect(
        expectReadingOrderMatchesLayout(page, "combobox"),
      ).rejects.toThrow(
        "Select parts: item 2 is neither right of nor below item 1",
      );
    },
  );
});
