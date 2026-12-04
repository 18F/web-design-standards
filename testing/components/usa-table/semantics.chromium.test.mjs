import { describe } from "vitest";
import { axProperties, axText } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-table/browser.mjs";

const cellSelector = (row, column) =>
  `#table-example tbody tr:nth-child(${row}) > td:nth-of-type(${column})`;

/**
 * Screen readers hear a stacked cell through the accessibility tree: each
 * data cell is exposed as a cell whose text is the column label the page
 * paints before its value, then the value.
 */
async function expectStackedLabelsExposed(page) {
  const labels = await page
    .locator("#table-example tbody tr:first-child > td")
    .evaluateAll((cells) => cells.map((cell) => cell.dataset.label));
  expect(labels, "Column labels").toEqual(["Description", "Year"]);
  for (let row = 1; row <= 4; row += 1)
    for (const [index, label] of labels.entries()) {
      const selector = cellSelector(row, index + 1);
      expect(
        await axProperties(page, selector),
        `Row ${row} ${label} cell in the accessibility tree`,
      ).toMatchObject({ ignored: false, role: "cell" });
      // Chromium joins the generated text and the value without a space.
      const text = await axText(page, selector);
      const value = await page
        .locator(selector)
        .evaluate((cell) => cell.textContent.replace(/\s+/g, " ").trim());
      expect(
        text.startsWith(label) && text.slice(label.length).trim() === value,
        `Row ${row} ${label} cell text must be "${label}" then "${value}", not "${text}"`,
      ).toBe(true);
    }
}

describe("stacked variant", () => {
  test("[TB-S08] The accessibility tree exposes each stacked cell's column label before its value", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked");
    await expectStackedLabelsExposed(page);
  });
});

describe("stacked-header variant", () => {
  test("[TB-S08] The accessibility tree exposes each stacked cell's column label before its value", async ({
    page,
    openTable,
  }) => {
    await openTable("stacked-header");
    await expectStackedLabelsExposed(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the stacked table's generated labels get empty alternative
   * text, so they are painted but not exposed.
   * Expected: the label exposure check rejects the first cell's text.
   */
  test(
    "[TB-S08] A stacked label hidden from the accessibility tree fails the label exposure check",
    { tags: ["control"] },
    async ({ page, openTable }) => {
      await openTable("stacked");
      await page.addStyleTag({
        content:
          '.usa-table--stacked td[data-label]::before { content: attr(data-label) / "" !important; }',
      });
      await expect(expectStackedLabelsExposed(page)).rejects.toThrow(
        'Row 1 Description cell text must be "Description" then',
      );
    },
  );
});
