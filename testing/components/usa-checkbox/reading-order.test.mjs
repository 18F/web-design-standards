import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { removeAuthorStyles } from "#support/layout.mjs";
import {
  expectAriaOrder,
  expectRealTextInOrder,
} from "#support/reading-order.mjs";
import {
  description,
  instruction,
  names,
} from "#components/usa-checkbox/example.mjs";

/**
 * With author CSS removed, every label is visible real text (no images), the
 * tile description stays inside the first tile label, and the accessibility
 * tree reads the legend, then each choice in order.
 */
async function expectLegendThenChoicesInReadingOrder(page, { groups }) {
  const fieldsets = page.locator("fieldset");
  expect(await fieldsets.count()).toBe(groups);
  for (const group of await fieldsets.all()) {
    const labels = group.locator(".usa-checkbox__label");
    expect(await labels.count()).toBe(4);
    const tile =
      (await group.locator(".usa-checkbox__input--tile").count()) > 0;
    const expected = names.map((name, index) =>
      tile && index === 0 ? `${name} ${description}` : name,
    );
    await expectRealTextInOrder(labels, expected);
    await expectAriaOrder(group, [
      `group "${instruction}"`,
      ...expected.map((text) => `checkbox "${text}"`),
    ]);
  }
}

describe("default variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("tile variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("disabled variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("disabled tile variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("disabled-tile");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("aria-disabled variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("aria-disabled tile variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("aria-disabled-tile");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("indeterminate variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("indeterminate tile variant", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate-tile");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 1 });
  });
});

describe("test pattern", () => {
  test("[CB-O01] Every legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("test");
    await removeAuthorStyles(page);
    await expectLegendThenChoicesInReadingOrder(page, { groups: 2 });
  });
});
