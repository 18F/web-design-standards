import { describe } from "vitest";
import { axText } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-link/browser.mjs";
import {
  layouts,
  sentenceSelector,
  sentenceText,
} from "#components/usa-link/links.mjs";

/**
 * Scenario: read the text Chromium's accessibility tree, which screen
 * readers read, holds for each paragraph.
 * Expected: each paragraph reads its words in order, with any hidden
 * external label right before the link's visible text, so the label is
 * announced with the link and not after it or apart from it.
 */
async function expectSentencesReadInOrder(page, variant) {
  for (const [index, link] of layouts[variant].entries())
    expect(
      await axText(page, await sentenceSelector(page, index)),
      `Sentence ${index + 1} text`,
    ).toBe(sentenceText(link));
}

describe("default variant", () => {
  test("[LK-O02] Each sentence reads in order with any hidden external label just before its link text", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectSentencesReadInOrder(page, "default");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-O02] Each sentence reads in order with any hidden external label just before its link text", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectSentencesReadInOrder(page, "long-labels");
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
   * Scenario: move the hidden external label from before the link text to
   * after it, then run the sentence text check.
   * Expected: the check rejects the first external link's sentence.
   */
  test("[LK-O02] A hidden external label after the link text fails the sentence text check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page.addStyleTag({
      content:
        '.usa-link--external::before { content: none !important; } .usa-link--external::after { content: "External." !important; }',
    });
    await expect(expectSentencesReadInOrder(page, "default")).rejects.toThrow(
      "Sentence 3 text",
    );
  });

  /**
   * Scenario: hide the generated label of the new-tab link with display:
   * none, then run the sentence text check.
   * Expected: the check rejects that sentence, which no longer says the link
   * opens a new tab.
   */
  test("[LK-O02] A new-tab link without its hidden label fails the sentence text check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page.addStyleTag({
      content:
        '.usa-link--external[target="_blank"]::before { display: none !important; }',
    });
    await expect(
      expectSentencesReadInOrder(page, "long-labels"),
    ).rejects.toThrow("Sentence 3 text");
  });
});
