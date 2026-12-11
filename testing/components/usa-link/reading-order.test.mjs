import { describe } from "vitest";
import { test, expect } from "#components/usa-link/browser.mjs";
import { links, readingTree } from "#components/usa-link/links.mjs";

/**
 * Scenario: read the accessibility tree of the whole example.
 * Expected: each link is read inside its own paragraph, after the words
 * before it and before the words after it, and the paragraphs come in
 * document order, so no link is announced away from the sentence that
 * explains it.
 */
async function expectLinksReadInTheirSentences(page, variant) {
  expect(
    await page.locator("#link-example").ariaSnapshot(),
    "The link example tree",
  ).toBe(readingTree(variant));
}

describe("default variant", () => {
  test("[LK-O01] Each link is read in its place within its sentence", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await expectLinksReadInTheirSentences(page, "default");
  });
});

describe("consumer visited example", () => {
  test("[LK-O01] Each link is read in its place within its sentence", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await openLink("visited");
    await expectLinksReadInTheirSentences(page, "visited");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-O01] Each link is read in its place within its sentence", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await expectLinksReadInTheirSentences(page, "long-labels");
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
   * Scenario: move the first link to the end of its paragraph, then run the
   * sentence reading check.
   * Expected: the check rejects the tree, which reads the link after the
   * words that follow it.
   */
  test("[LK-O01] A link moved to the end of its sentence fails the sentence reading check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await page
      .locator(links)
      .first()
      .evaluate((link) => link.parentElement.append(link));
    await expect(
      expectLinksReadInTheirSentences(page, "default"),
    ).rejects.toThrow("The link example tree");
  });

  /**
   * Scenario: move the hidden external label from before the link text to
   * after it, then run the sentence reading check.
   * Expected: the check rejects the tree, whose external link names now end
   * with the label.
   */
  test("[LK-O01] A hidden external label after the link text fails the sentence reading check", async ({
    page,
    openLink,
  }) => {
    await openLink("long-labels");
    await page.addStyleTag({
      content:
        '.usa-link--external::before { content: none !important; } .usa-link--external::after { content: "External." !important; }',
    });
    await expect(
      expectLinksReadInTheirSentences(page, "long-labels"),
    ).rejects.toThrow("The link example tree");
  });
});
