import { describe } from "vitest";
import { test, expect } from "#components/usa-tag/browser.mjs";
import { removeAuthorStyles } from "#support/layout.mjs";
import { expectRealTextInOrder } from "#support/reading-order.mjs";

/**
 * Scenario: remove author CSS and read the buttons around the example and the
 * tag in document order.
 * Expected: each is visible real text, with no image, and the tag's text is
 * read between the two buttons.
 */
async function expectTagTextWithoutCss(page, text) {
  await removeAuthorStyles(page);
  await expectRealTextInOrder(
    page.locator("#before-tag, .usa-tag, #after-tag"),
    ["Before tags", text, "After tags"],
  );
}

describe("default variant", () => {
  test("[TG-O01] The tag reads as visible real text between its neighbors without author CSS", async ({
    page,
    openTag,
  }) => {
    await openTag();
    await expectTagTextWithoutCss(page, "Info");
  });

  /**
   * Scenario: the tag's text is replaced by an image whose alternative text
   * is "Info".
   * Expected: the real text check rejects the tag, which has no text of its
   * own.
   */
  test(
    "[TG-O01] A tag drawn as an image of text fails the real text check",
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
      await expect(expectTagTextWithoutCss(page, "Info")).rejects.toThrow(
        "Real text in reading order",
      );
    },
  );
});

describe("big variant", () => {
  test("[TG-O01] The tag reads as visible real text between its neighbors without author CSS", async ({
    page,
    openTag,
  }) => {
    await openTag("big");
    await expectTagTextWithoutCss(page, "Big");
  });
});
