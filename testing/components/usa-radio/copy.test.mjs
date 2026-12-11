import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { labels, legend } from "#components/usa-radio/example.mjs";

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * This is the copy contract for this example, not a judgment of arbitrary
 * application wording. The legend and each label identify the choice without
 * relying on sensory characteristics.
 */
async function expectLiteralNonsensoryCopy(page) {
  const legendElement = page.locator("fieldset > legend");
  expect(await legendElement.isVisible()).toBe(true);
  expect(normalizeSpace(await legendElement.innerText())).toBe(legend);
  const optionLabels = page.locator(".usa-radio__label");
  expect(await optionLabels.count()).toBe(4);
  for (const [index, name] of labels.entries()) {
    expect(await optionLabels.nth(index).isVisible()).toBe(true);
    expect((await optionLabels.nth(index).innerText()).trim()).toMatch(
      new RegExp(`^${escapeRegExp(name)}`),
    );
  }
}

describe("default variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("default");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});

describe("tile variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("tile");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});

describe("disabled variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("disabled");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});

describe("disabled tile variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("disabled-tile");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});

describe("aria-disabled variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});

describe("aria-disabled tile variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("aria-disabled-tile");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});

describe("unselected variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("unselected");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});

describe("unselected tile variant", () => {
  test(
    "[RB-C01] The example retains its selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openRadio }) => {
      await openRadio("unselected-tile");
      await expectLiteralNonsensoryCopy(page);
    },
  );
});
