import { describe } from "vitest";
import { test, expect } from "#components/usa-combo-box/browser.mjs";
import { removeAuthorStyles } from "#support/layout.mjs";
import {
  labelFor,
  multipleLabels,
  select,
} from "#components/usa-combo-box/assertions.mjs";

/**
 * With author styles removed, each combo box keeps one visible label before
 * its field, and its options stay real text in their source order.
 */
async function expectUnstyledOrder(page, labels) {
  await removeAuthorStyles(page);
  expect(await page.locator(".usa-combo-box").count()).toBe(labels.length);
  for (const [index, text] of labels.entries()) {
    const label = await labelFor(page, index);
    expect(await label.isVisible()).toBe(true);
    expect((await label.textContent()).trim()).toBe(text);
    const texts = await select(page, index).locator("option").allTextContents();
    expect(texts.length).toBeGreaterThan(20);
    expect(texts.slice(0, 4)).toEqual([
      "Select a fruit",
      "Apple",
      "Apricot",
      "Avocado",
    ]);
    expect(texts.at(-1)).toBe("Yuzu");
    expect(texts.every((item) => item.trim().length > 0)).toBe(true);
    expect(
      await label.evaluate(
        (element) =>
          element.compareDocumentPosition(
            document.getElementById(element.htmlFor),
          ) & window.Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBeTruthy();
  }
}

describe("default variant", () => {
  test("[CX-O01] Label and options keep their text and order without CSS", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("default");
    await expectUnstyledOrder(page, ["Select a fruit"]);
  });
});

describe("multiple variant", () => {
  test("[CX-O01] Labels and options keep their text and order without CSS", async ({
    page,
    openComboBox,
  }) => {
    await openComboBox("multiple");
    await expectUnstyledOrder(page, multipleLabels);
  });
});
