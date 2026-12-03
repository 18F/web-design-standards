import { describe } from "vitest";
import { test, expect } from "#components/usa-modal/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { openByClick, opener, shipped } from "#components/usa-modal/dialog.mjs";

/**
 * The opener, heading and each footer action name its choice, and the icon-only
 * close button is named "Close this window" with its SVG hidden from assistive
 * technology.
 */
async function expectShippedWording(page, openModal, variant) {
  const { opener: openerName, heading, actions } = shipped[variant];
  await openModal(variant);
  expect(normalizeSpace(await page.locator(opener).innerText())).toBe(
    openerName,
  );
  const dialog = await openByClick(page, openModal, variant);
  expect(normalizeSpace(await dialog.locator("h2").innerText())).toBe(heading);
  const footer = dialog.locator(".usa-modal__footer button");
  expect((await footer.allInnerTexts()).map(normalizeSpace)).toEqual(actions);
  for (const name of actions)
    expect(
      await dialog.getByRole("button", { name, exact: true }).count(),
    ).toBe(1);
  const close = dialog.locator(".usa-modal__close");
  const expected = variant === "forced-action" ? 0 : 1;
  expect(await close.count()).toBe(expected);
  expect(
    await dialog
      .getByRole("button", { name: "Close this window", exact: true })
      .count(),
  ).toBe(expected);
  expect(await close.locator('svg[aria-hidden="true"]').count()).toBe(expected);
}

describe("default variant", () => {
  test(
    "[MD-C01] The opener, heading, actions and close button carry the shipped names",
    { tags: ["reviewed-copy"] },
    async ({ page, openModal }) => {
      await expectShippedWording(page, openModal, "default");
    },
  );
});

describe("large variant", () => {
  test(
    "[MD-C01] The opener, heading, actions and close button carry the shipped names",
    { tags: ["reviewed-copy"] },
    async ({ page, openModal }) => {
      await expectShippedWording(page, openModal, "large");
    },
  );
});

describe("forced-action variant", () => {
  test(
    "[MD-C01] The opener, heading and both choices carry the shipped names, with no close button",
    { tags: ["reviewed-copy"] },
    async ({ page, openModal }) => {
      await expectShippedWording(page, openModal, "forced-action");
    },
  );
});

describe("nested-form variant", () => {
  test(
    "[MD-C01] The opener, heading, actions and close button carry the shipped names",
    { tags: ["reviewed-copy"] },
    async ({ page, openModal }) => {
      await expectShippedWording(page, openModal, "nested-form");
    },
  );
});
