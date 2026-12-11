import { describe } from "vitest";
import { test, expect } from "#components/usa-banner/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  copy,
  example,
  expectGuidanceOpen,
  guidanceFor,
  lockName,
  toggle,
} from "#components/usa-banner/assertions.mjs";

/** The trimmed, whitespace-normalized text of the first match of `selector`. */
const textOf = async (page, selector) =>
  normalizeSpace(await example(page).locator(selector).first().textContent());

/**
 * Scenario: read the banner's region label, header text, header action and
 * button text.
 * Expected: each is the wording the story's content file, or the web
 * component's own copy, ships.
 */
async function expectHeaderCopy(page, variant) {
  const { label, text, action } = copy[variant];
  expect(
    await example(page).locator(".usa-banner").getAttribute("aria-label"),
    "Region label",
  ).toBe(label);
  expect(await textOf(page, ".usa-banner__header-text"), "Header text").toBe(
    text,
  );
  expect(
    await textOf(page, ".usa-banner__header-action"),
    "Header action",
  ).toBe(action);
  expect(await textOf(page, ".usa-banner__button-text"), "Button text").toBe(
    action,
  );
}

/**
 * Scenario: open the guidance and read each block's bold lead-in, then the
 * HTTPS block's words for the lock and the address prefix, and the lock
 * icon's name.
 * Expected: the lead-ins are the story's two headings, and the HTTPS block
 * names the lock in words and https:// in text beside the named lock icon,
 * so it does not rely on the icon's shape alone.
 */
async function expectGuidanceCopy(page, variant) {
  const { headings, lock } = copy[variant];
  const button = toggle(page);
  await button.click();
  await expectGuidanceOpen(button, true);
  const blocks = guidanceFor(button).locator(".usa-banner__guidance p");
  expect(await blocks.count(), "Guidance paragraphs").toBe(2);
  const leadIns = [];
  for (const block of await blocks.all())
    leadIns.push(
      normalizeSpace(await block.locator("strong").first().innerText()),
    );
  expect(leadIns, "Guidance lead-ins").toEqual(headings);
  const https = blocks.nth(1);
  const bold = (await https.locator("strong").allInnerTexts()).map(
    normalizeSpace,
  );
  expect(bold, "HTTPS guidance bold words").toEqual([
    headings[1],
    lock,
    "https://",
  ]);
  expect(
    await https.getByRole("img", { name: lockName, exact: true }).count(),
    "Named lock icons in the HTTPS guidance",
  ).toBe(1);
}

describe("default variant", () => {
  test(
    "[BN-C01] The region label, header and button read the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await expectHeaderCopy(page, "default");
    },
  );

  test(
    "[BN-C02] The guidance names the domain and the lock in words",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await expectGuidanceCopy(page, "default");
    },
  );
});

describe("default-spanish variant", () => {
  test(
    "[BN-C01] The region label, header and button read the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("default-spanish");
      await expectHeaderCopy(page, "default-spanish");
    },
  );

  test(
    "[BN-C02] The guidance names the domain and the lock in words",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("default-spanish");
      await expectGuidanceCopy(page, "default-spanish");
    },
  );
});

describe("mil variant", () => {
  test(
    "[BN-C01] The region label, header and button read the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("mil");
      await expectHeaderCopy(page, "mil");
    },
  );

  test(
    "[BN-C02] The guidance names the domain and the lock in words",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("mil");
      await expectGuidanceCopy(page, "mil");
    },
  );
});

describe("mil-spanish variant", () => {
  test(
    "[BN-C01] The region label, header and button read the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("mil-spanish");
      await expectHeaderCopy(page, "mil-spanish");
    },
  );

  test(
    "[BN-C02] The guidance names the domain and the lock in words",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("mil-spanish");
      await expectGuidanceCopy(page, "mil-spanish");
    },
  );
});

describe("consumer web component example", () => {
  test(
    "[BN-C01] The region label, header and button read the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component");
      await expectHeaderCopy(page, "web-component");
    },
  );

  test(
    "[BN-C02] The guidance names the domain and the lock in words",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component");
      await expectGuidanceCopy(page, "web-component");
    },
  );
});

describe("consumer Spanish web component example", () => {
  test(
    "[BN-C01] The region label, header and button read the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-spanish");
      await expectHeaderCopy(page, "web-component-spanish");
    },
  );

  test(
    "[BN-C02] The guidance names the domain and the lock in words",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-spanish");
      await expectGuidanceCopy(page, "web-component-spanish");
    },
  );
});

describe("consumer mil web component example", () => {
  test(
    "[BN-C01] The region label, header and button read the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-mil");
      await expectHeaderCopy(page, "web-component-mil");
    },
  );

  test(
    "[BN-C02] The guidance names the domain and the lock in words",
    { tags: ["reviewed-copy"] },
    async ({ page, openBanner }) => {
      await openBanner("web-component-mil");
      await expectGuidanceCopy(page, "web-component-mil");
    },
  );
});
