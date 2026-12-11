import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  affix,
  card,
  errorCard,
  label,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";

/** Each field's label reads exactly as shipped. */
async function expectShippedLabels(page, fields) {
  for (const field of fields)
    expect(normalizeSpace(await label(page, field).innerText()), "Label").toBe(
      field.label,
    );
}

describe("prefix variant", () => {
  test(
    "[PS-C01] Each label carries the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await expectShippedLabels(page, [card, errorCard]);
    },
  );
});

describe("suffix variant", () => {
  test(
    "[PS-C01] Each label carries the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await expectShippedLabels(page, [weight]);
    },
  );

  test(
    "[PS-C02] The suffix abbreviates the unit the label spells out",
    { tags: ["reviewed-copy"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      expect(
        normalizeSpace(await affix(page, weight).innerText()),
        "Suffix",
      ).toBe(weight.unit);
      expect(
        normalizeSpace(await label(page, weight).innerText()),
        "The label must spell out the unit the hidden suffix abbreviates",
      ).toMatch(/\bin pounds$/);
    },
  );
});
