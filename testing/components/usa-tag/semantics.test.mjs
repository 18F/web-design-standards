import { describe } from "vitest";
import { test, expect } from "#components/usa-tag/browser.mjs";

/**
 * Playwright computes the accessibility tree of the example from the DOM and
 * ARIA. The tag is a plain span, so its text belongs to the page with no role
 * of its own, in the letter case the template writes; the uppercase styling
 * is not part of this tree.
 */
async function expectTagTextExposed(page, text) {
  expect(
    await page.locator("#tag-example").ariaSnapshot(),
    "Tag text in the accessibility tree",
  ).toBe(`- text: ${text}`);
}

describe("default variant", () => {
  /** Expected: the example exposes only the text "Info", with no role. */
  test("[TG-S01] The tag text is plain page text in the accessibility tree", async ({
    page,
    openTag,
  }) => {
    await openTag();
    await expectTagTextExposed(page, "Info");
  });

  /**
   * Scenario: the tag gets aria-hidden="true", so its text is painted but
   * left out of the accessibility tree.
   * Expected: the text exposure check rejects the empty example.
   */
  test(
    "[TG-S01] A tag hidden from the accessibility tree fails the text exposure check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openTag();
      await page
        .locator(".usa-tag")
        .evaluate((tag) => tag.setAttribute("aria-hidden", "true"));
      await expect(expectTagTextExposed(page, "Info")).rejects.toThrow(
        "Tag text in the accessibility tree",
      );
    },
  );

  /**
   * Scenario: the tag's text is replaced by an image whose alternative text
   * is "Info".
   * Expected: the text exposure check rejects the image role in place of
   * page text.
   */
  test(
    "[TG-S01] A tag drawn as an image of text fails the text exposure check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openTag();
      await page.locator(".usa-tag").evaluate((tag) => {
        const image = document.createElement("img");
        image.alt = tag.textContent;
        image.src =
          "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='20'/>";
        tag.replaceChildren(image);
      });
      await expect(expectTagTextExposed(page, "Info")).rejects.toThrow(
        "Tag text in the accessibility tree",
      );
    },
  );
});

describe("big variant", () => {
  /** Expected: the example exposes only the text "Big", with no role. */
  test("[TG-S01] The tag text is plain page text in the accessibility tree", async ({
    page,
    openTag,
  }) => {
    await openTag("big");
    await expectTagTextExposed(page, "Big");
  });
});
