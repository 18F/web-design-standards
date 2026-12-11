import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { instruction, names } from "#components/usa-checkbox/example.mjs";

/**
 * The reviewed literal instruction in every group identifies the task without
 * depending on color, location, shape, orientation or sound. This protects
 * known example wording; it does not judge arbitrary consumer instructions.
 */
async function expectSelectionInstructionInEachGroup(page, { groups }) {
  const legends = page.locator("fieldset > legend");
  expect(await legends.count()).toBe(groups);
  for (const legend of await legends.all()) {
    expect(await legend.isVisible()).toBe(true);
    expect(normalizeSpace(await legend.innerText())).toBe(instruction);
  }
}

/**
 * This is the copy contract for this example, not a judgment of arbitrary
 * application wording. The legend identifies the task and permits any choice.
 */
async function expectHistoricalFigureCopy(page) {
  expect(await page.locator("legend").innerText()).toBe(instruction);
  for (const [index, name] of names.entries()) {
    const label = page.locator(".usa-checkbox__label").nth(index);
    expect(await label.isVisible()).toBe(true);
    expect((await label.innerText()).trim()).toMatch(new RegExp(`^${name}`));
    expect(
      await page
        .getByRole("checkbox", { name: new RegExp(`^${name}`) })
        .count(),
    ).toBe(1);
  }
}

describe("default variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("default");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );

  test(
    "[CB-C02] The example retains the selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("default");
      await expectHistoricalFigureCopy(page);
    },
  );
});

describe("tile variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("tile");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );

  test(
    "[CB-C02] The example retains the selection instruction and historical-figure names",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("tile");
      await expectHistoricalFigureCopy(page);
    },
  );
});

describe("disabled variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("disabled");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );
});

describe("disabled tile variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("disabled-tile");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );
});

describe("aria-disabled variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("aria-disabled");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );
});

describe("aria-disabled tile variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("aria-disabled-tile");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );
});

describe("indeterminate variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );
});

describe("indeterminate tile variant", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("indeterminate-tile");
      await expectSelectionInstructionInEachGroup(page, { groups: 1 });
    },
  );
});

describe("test pattern", () => {
  test(
    "[CB-C01] Every group retains its nonsensory selection instruction",
    { tags: ["reviewed-copy"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("test");
      await expectSelectionInstructionInEachGroup(page, { groups: 2 });
    },
  );
});
