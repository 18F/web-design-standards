import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  heading,
  labels,
  links,
  sentences,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Scenario: read the heading, each list item and each link in the story's
 * literal copy.
 * Expected: the heading reads "Key information", each item is one sentence
 * that says what to do, and every link is named by its visible label, which
 * names its destination within that sentence.
 */
async function expectCopyDescribesPurpose(page) {
  expect(
    normalizeSpace(
      await page.locator(".usa-summary-box__heading").textContent(),
    ),
    "The heading",
  ).toBe(heading);
  const items = await page
    .locator(".usa-summary-box li")
    .evaluateAll((elements) => elements.map((item) => item.textContent));
  expect(items.map(normalizeSpace), "Item sentences").toEqual(sentences);
  const shown = await page
    .locator(links)
    .evaluateAll((elements) => elements.map((link) => link.textContent));
  expect(shown.map(normalizeSpace), "Link labels").toEqual(labels);
  for (const [index, label] of labels.entries())
    expect(
      await page.locator(links).nth(index).getAttribute("aria-label"),
      `The link "${label}" must be named by its label`,
    ).toBeNull();
}

describe("default variant", () => {
  test(
    "[SB-C01] The heading, item sentences and link labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openSummaryBox }) => {
      await openSummaryBox("default");
      await expectCopyDescribesPurpose(page);
    },
  );
});
