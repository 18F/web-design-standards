import { describe } from "vitest";
import { test, expect } from "#components/usa-text-input/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import { expectFocus } from "#support/focus.mjs";
import { fillFields } from "#components/usa-text-input/fields.mjs";

describe("default variant", () => {
  test("[TI-A01] Axe reports no violations with text typed in both fields", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default");
    await fillFields(page);
    await expectNoAxeViolations(page);
  });
});

describe("disabled variant", () => {
  test("[TI-A01] Axe reports no violations", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("disabled");
    await expectNoAxeViolations(page);
  });
});

describe("aria-disabled variant", () => {
  test("[TI-A01] Axe reports no violations", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("aria-disabled");
    await expectNoAxeViolations(page);
  });
});

describe("error variant", () => {
  test("[TI-A01] Axe reports no violations with text typed in both fields", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("error");
    await fillFields(page);
    await expectNoAxeViolations(page);
  });
});

describe("showcase variant", () => {
  test("[TI-A01] Axe reports no violations", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("showcase");
    await expectNoAxeViolations(page);
  });
});

describe("success configuration", () => {
  test("[TI-A01] Axe reports no violations with text typed in both fields", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("success");
    await fillFields(page);
    await expectNoAxeViolations(page);
  });
});

describe("width-2xs configuration", () => {
  test("[TI-A01] Axe reports no violations with text typed in both fields", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("width-2xs");
    await fillFields(page);
    await expectNoAxeViolations(page);
  });
});

describe("consumer sticky header example", () => {
  test("[TI-A01] Axe reports no violations", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default", { layout: "sticky" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer card example", () => {
  test("[TI-A01] Axe reports no violations", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("default", { layout: "card" });
    await expectNoAxeViolations(page);
  });
});

describe("consumer review example", () => {
  test("[TI-A01] Axe reports no violations with the errors shown and during review", async ({
    page,
    openTextInput,
  }) => {
    await openTextInput("review");
    await page.getByRole("button", { name: "Review text" }).click();
    expect(await page.locator(".usa-error-message").count()).toBe(2);
    await expectNoAxeViolations(page);
    await fillFields(page);
    await page.getByRole("button", { name: "Review text" }).click();
    await expectFocus(page, "review-heading");
    await expectNoAxeViolations(page);
  });
});
