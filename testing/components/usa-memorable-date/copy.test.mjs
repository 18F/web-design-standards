import { describe } from "vitest";
import { test, expect } from "#components/usa-memorable-date/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  fields,
  groupHint,
  groupHintId,
  legend,
} from "#components/usa-memorable-date/date.mjs";

/** The legend, group hint, labels and field hints read exactly as shipped. */
async function expectShippedWording(page) {
  const text = async (selector) =>
    normalizeSpace(await page.locator(selector).textContent());
  expect(await text(".usa-legend"), "Legend").toBe(legend);
  expect(await text(`#${groupHintId}`), "Group hint").toBe(groupHint);
  for (const { id, label, hint } of fields) {
    expect(await text(`label[for="${id}"]`), `${label} label`).toBe(label);
    expect(await text(`#${id}-hint`), `${label} hint`).toBe(hint);
  }
}

describe("default variant", () => {
  test(
    "[MM-C01] The legend, labels and hints carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openMemorableDate }) => {
      await openMemorableDate("default");
      await expectShippedWording(page);
    },
  );
});
