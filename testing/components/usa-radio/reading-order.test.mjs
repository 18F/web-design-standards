import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { removeAuthorStyles } from "#support/layout.mjs";
import {
  expectAriaOrder,
  expectRealTextInOrder,
} from "#support/reading-order.mjs";
import { labels, legend, tileLabels } from "#components/usa-radio/example.mjs";

/**
 * With author CSS removed, every label is visible real text (no images), the
 * tile description stays inside the second tile label, and the accessibility
 * tree reads the legend, then each choice in order.
 */
async function expectLabelsInReadingOrder(page, expected) {
  const group = page.locator("fieldset");
  const optionLabels = group.locator(".usa-radio__label");
  expect(await optionLabels.count()).toBe(4);
  await expectRealTextInOrder(optionLabels, expected);
  await expectAriaOrder(group, [
    `group "${legend}"`,
    ...expected.map((text) => `radio "${text}"`),
  ]);
}

describe("default variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("default");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, labels);
  });
});

describe("tile variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("tile");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, tileLabels);
  });
});

describe("disabled variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, labels);
  });
});

describe("disabled tile variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("disabled-tile");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, tileLabels);
  });
});

describe("aria-disabled variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, labels);
  });
});

describe("aria-disabled tile variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("aria-disabled-tile");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, tileLabels);
  });
});

describe("unselected variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, labels);
  });
});

describe("unselected tile variant", () => {
  test("[RB-O01] The legend precedes its labels and descriptions in reading order without author CSS", async ({
    page,
    openRadio,
  }) => {
    await openRadio("unselected-tile");
    await removeAuthorStyles(page);
    await expectLabelsInReadingOrder(page, tileLabels);
  });
});
