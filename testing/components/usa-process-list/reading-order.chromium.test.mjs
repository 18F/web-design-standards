import { describe } from "vitest";
import { axText } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-process-list/browser.mjs";

/**
 * Screen readers hear each step's number through the accessibility tree,
 * where Chromium exposes the generated `::before` text: every step's exposed
 * text starts with its position in the list, then its title, so the number
 * is read first and matches the number shown.
 */
async function expectNumbersExposedBeforeTitles(page) {
  const titles = await page
    .locator(".usa-process-list__heading")
    .evaluateAll((headings) =>
      headings.map((heading) => heading.textContent.trim()),
    );
  expect(titles.length, "Step title count").toBe(3);
  for (const [index, title] of titles.entries()) {
    const step = index + 1;
    const expected = `${step}${title}`;
    const text = await axText(
      page,
      `.usa-process-list > li:nth-child(${step})`,
    );
    expect(text.slice(0, expected.length), `Step ${step} exposed text`).toBe(
      expected,
    );
  }
}

describe("default variant", () => {
  test("[PL-O02] Each step number is exposed before its title", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await expectNumbersExposedBeforeTitles(page);
  });
});

describe("custom-sizing variant", () => {
  test("[PL-O02] Each step number is exposed before its title", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await expectNumbersExposedBeforeTitles(page);
  });
});

describe("no-text variant", () => {
  test("[PL-O02] Each step number is exposed before its title", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("no-text");
    await expectNumbersExposedBeforeTitles(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the default numbers keep showing but get empty alternative
   * text, `content: counter(...) / ""`, which hides them from the
   * accessibility tree.
   * Expected: the number exposure check rejects the first step for exposing
   * its title without its number.
   */
  test("[PL-O02] A number hidden from the accessibility tree fails the number exposure check", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await page.addStyleTag({
      content:
        '.usa-process-list__item::before { content: counter(usa-numbered-list, decimal) / "" !important; }',
    });
    await expect(expectNumbersExposedBeforeTitles(page)).rejects.toThrow(
      "Step 1 exposed text",
    );
  });

  /**
   * Scenario: the default list counts down, so the first step shows and
   * exposes 3.
   * Expected: the number exposure check rejects the first step's number.
   */
  test("[PL-O02] A number that does not match its step fails the number exposure check", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await page.addStyleTag({
      content:
        ".usa-process-list { counter-reset: usa-numbered-list 4 !important; } .usa-process-list > li { counter-increment: usa-numbered-list -1 !important; }",
    });
    await expect(expectNumbersExposedBeforeTitles(page)).rejects.toThrow(
      "Step 1 exposed text",
    );
  });
});
