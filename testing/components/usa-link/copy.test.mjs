import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  hiddenLabels,
  layouts,
  links,
  sentenceText,
} from "#components/usa-link/links.mjs";

/**
 * Scenario: read each link's visible text, the text `external-link.scss`
 * generates in its ::before and the sentence around it, in the story's
 * literal copy.
 * Expected: every link is named by its reviewed visible label with no
 * aria-label, each external link generates "External." or "External, opens
 * in a new tab." to match its target, other links generate nothing, and each
 * sentence keeps the words that give its link a purpose in context.
 */
async function expectCopyDescribesPurpose(page, variant) {
  const layout = layouts[variant];
  const read = await page.locator(links).evaluateAll((elements) =>
    elements.map((link) => ({
      label: link.textContent,
      ariaLabel: link.getAttribute("aria-label"),
      generated: getComputedStyle(link, "::before").content,
      sentence: link.closest("p").textContent,
    })),
  );
  expect(
    read.map(({ label }) => normalizeSpace(label)),
    "Link labels",
  ).toEqual(layout.map(({ label }) => label));
  for (const [index, link] of layout.entries()) {
    const { ariaLabel, generated, sentence } = read[index];
    expect(
      ariaLabel,
      `The link "${link.label}" must be named by its label`,
    ).toBeNull();
    expect(
      generated,
      `The hidden label of link ${index + 1}, "${link.label}"`,
    ).toBe(link.external ? `"${hiddenLabels[link.external]}"` : "none");
    expect(
      normalizeSpace(sentence),
      `The sentence around link ${index + 1}, "${link.label}"`,
    ).toBe(sentenceText({ ...link, external: undefined }));
  }
}

describe("default variant", () => {
  test(
    "[LK-C01] Link text, hidden external labels and sentences describe each link's purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openLink }) => {
      await openLink("default");
      await expectCopyDescribesPurpose(page, "default");
    },
  );
});

describe("consumer long-labels example", () => {
  test(
    "[LK-C01] Link text, hidden external labels and sentences describe each link's purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openLink }) => {
      await openLink("long-labels");
      await expectCopyDescribesPurpose(page, "long-labels");
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control", "reviewed-copy"] }, () => {
  /**
   * Scenario: rename the first link "click here", then run the copy check.
   * Expected: the check rejects the labels.
   */
  test("[LK-C01] A renamed link fails the copy check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .first()
      .evaluate((link) => {
        link.textContent = "click here";
      });
    await expect(expectCopyDescribesPurpose(page, "default")).rejects.toThrow(
      "Link labels",
    );
  });

  /**
   * Scenario: give the same-tab external link an aria-label equal to its
   * text, then run the copy check.
   * Expected: the check rejects the aria-label.
   */
  test("[LK-C01] A link named by aria-label fails the copy check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.setAttribute("aria-label", "external website"));
    await expect(expectCopyDescribesPurpose(page, "default")).rejects.toThrow(
      'The link "external website" must be named by its label',
    );
  });

  /**
   * Scenario: make the new-tab link generate the same-tab hidden label,
   * then run the copy check.
   * Expected: the check rejects that link's hidden label, which no longer
   * says it opens a new tab.
   */
  test("[LK-C01] A new-tab link without the new tab label fails the copy check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page.addStyleTag({
      content:
        '.usa-link--external[target="_blank"]::before { content: "External." !important; }',
    });
    await expect(
      expectCopyDescribesPurpose(page, "long-labels"),
    ).rejects.toThrow(
      'The hidden label of link 3, "complete guide to federal accessibility requirements for public websites"',
    );
  });

  /**
   * Scenario: remove the words after the first link from its sentence, then
   * run the copy check.
   * Expected: the check rejects that sentence.
   */
  test("[LK-C01] A sentence that loses its context fails the copy check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .first()
      .evaluate((link) => link.nextSibling.remove());
    await expect(expectCopyDescribesPurpose(page, "default")).rejects.toThrow(
      'The sentence around link 1, "a text link"',
    );
  });
});
