import { describe } from "vitest";
import { test, expect } from "#components/usa-typography/browser.mjs";
import { expectEachTextContrast } from "#support/color.mjs";

/**
 * Every element in the examples that shows text of its own color, spans
 * placed straight in a div included: the dark background span and the fonts
 * specimen's Aa.
 */
const textElements =
  "#typography-example :is(h1, h2, h3, h4, h5, h6, p, li, caption, th, td, strong, b, a, div > span)";

/** The number of text elements each example shows. */
const textElementCounts = {
  default: 48,
  headings: 44,
  "line-length": 2,
  spacing: 22,
  fonts: 14,
  display: 7,
  "dark-background": 3,
};

/**
 * Each text element contrasts at least 4.5:1 with its background, or 3:1 for
 * text at least 24px, or bold and at least 18.67px.
 */
async function expectTextContrastIn(page, variant) {
  const elements = page.locator(textElements);
  expect(await elements.count(), "Text element count").toBe(
    textElementCounts[variant],
  );
  await expectEachTextContrast(elements, {
    state: "idle",
    largeText: true,
    minimumCount: textElementCounts[variant],
  });
}

/**
 * Every heading is shown larger than every heading at a deeper level, so the
 * size order matches the level order.
 */
async function expectHeadingSizesFollowLevels(page, count) {
  const headings = await page
    .locator("#typography-example :is(h1, h2, h3, h4, h5, h6)")
    .evaluateAll((elements) =>
      elements.map((heading) => ({
        level: Number(heading.tagName.slice(1)),
        size: Number.parseFloat(getComputedStyle(heading).fontSize),
        text: heading.textContent.trim(),
      })),
    );
  expect(headings.length, "Heading count").toBe(count);
  const problems = [];
  for (const higher of headings)
    for (const deeper of headings)
      if (deeper.level > higher.level && deeper.size >= higher.size)
        problems.push(
          `h${deeper.level} "${deeper.text}" at ${deeper.size}px is not smaller than h${higher.level} "${higher.text}" at ${higher.size}px`,
        );
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

describe("default variant", () => {
  /**
   * The template's style element gives every element in the light blue
   * section a white background.
   * Expected: preview label, heading, intro, paragraph, list and table text
   * has at least 4.5:1 contrast with its background, or 3:1 when it is at
   * least 24px, or bold and at least 18.67px.
   */
  test("[TY-V01] Every heading, paragraph, list item and table cell has at least 4.5:1 contrast", async ({
    page,
    openTypography,
  }) => {
    await openTypography("default");
    await expectTextContrastIn(page, "default");
  });

  /**
   * Scenario: the section heading's paragraph is painted rgb(140, 140, 140),
   * 3.36:1 on white.
   * Expected: the text contrast check rejects 16px text below 4.5:1.
   */
  test(
    "[TY-V01] A gray paragraph at 3.36:1 fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await openTypography("default");
      await page.addStyleTag({
        content:
          ".example-spacing > h3 + p { color: rgb(140, 140, 140) !important; }",
      });
      await expect(expectTextContrastIn(page, "default")).rejects.toThrow(
        "must contrast at least 4.5:1 with its background",
      );
    },
  );

  /**
   * Scenario: the page heading, 39px, is painted the same rgb(140, 140, 140),
   * 3.36:1 on white.
   * Expected: the text contrast check accepts large text above 3:1.
   */
  test(
    "[TY-V01] A gray page heading at 3.36:1 passes the text contrast check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await openTypography("default");
      await page.addStyleTag({
        content:
          ".example-spacing > h1 { color: rgb(140, 140, 140) !important; }",
      });
      await expectTextContrastIn(page, "default");
    },
  );

  /**
   * Expected: the five sample headings and the two preview labels get smaller
   * from h1 to h5, so a sighted reader sees the levels the headings expose.
   */
  test("[TY-V02] Heading text gets smaller with each heading level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("default");
    await expectHeadingSizesFollowLevels(page, 7);
  });

  /**
   * Scenario: the h4 is set to 2rem, larger than the h3 above it.
   * Expected: the heading size check rejects the h4.
   */
  test(
    "[TY-V02] An h4 larger than the h3 fails the heading size check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await openTypography("default");
      await page.addStyleTag({
        content: ".example-spacing > h4 { font-size: 2rem !important; }",
      });
      await expect(expectHeadingSizesFollowLevels(page, 7)).rejects.toThrow(
        'h4 "Subsection of the page" at 32px is not smaller than h3',
      );
    },
  );
});

describe("headings variant", () => {
  test("[TY-V01] Every heading, paragraph, list item and table cell has at least 4.5:1 contrast", async ({
    page,
    openTypography,
  }) => {
    await openTypography("headings");
    await expectTextContrastIn(page, "headings");
  });

  test("[TY-V02] Heading text gets smaller with each heading level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("headings");
    await expectHeadingSizesFollowLevels(page, 5);
  });
});

describe("line-length variant", () => {
  test("[TY-V01] The paragraph and its bold lead have at least 4.5:1 contrast", async ({
    page,
    openTypography,
  }) => {
    await openTypography("line-length");
    await expectTextContrastIn(page, "line-length");
  });
});

describe("spacing variant", () => {
  /**
   * Expected: text on the white page, the light gray rows and the dark
   * section has at least 4.5:1 contrast with its background, or 3:1 when it
   * is at least 24px, or bold and at least 18.67px.
   */
  test("[TY-V01] Text on the white, light gray and dark sections has at least 4.5:1 contrast", async ({
    page,
    openTypography,
  }) => {
    await openTypography("spacing");
    await expectTextContrastIn(page, "spacing");
  });

  test("[TY-V02] Heading text gets smaller with each heading level", async ({
    page,
    openTypography,
  }) => {
    await openTypography("spacing");
    await expectHeadingSizesFollowLevels(page, 6);
  });
});

describe("fonts variant", () => {
  /**
   * Expected: each typeface's heading, description and specimen text has at
   * least 4.5:1 contrast with its background, or 3:1 when it is at least
   * 24px, as the specimen's Aa is.
   */
  test("[TY-V01] Heading, description and specimen text has at least 4.5:1 contrast", async ({
    page,
    openTypography,
  }) => {
    await openTypography("fonts");
    await expectTextContrastIn(page, "fonts");
  });
});

describe("consumer display example", () => {
  test("[TY-V01] Display, intro, paragraph and list text has at least 4.5:1 contrast", async ({
    page,
    openTypography,
  }) => {
    await openTypography("display");
    await expectTextContrastIn(page, "display");
  });
});

describe("consumer dark background example", () => {
  /**
   * The link's hover and visited colors are the link component's to check.
   * Expected: the paragraph, its link in its default state and the span have
   * at least 4.5:1 contrast with the dark background.
   */
  test("[TY-V01] Paragraph, link and span text on the dark background has at least 4.5:1 contrast", async ({
    page,
    openTypography,
  }) => {
    await openTypography("dark-background");
    await expectTextContrastIn(page, "dark-background");
  });

  /**
   * Scenario: the dark background is replaced with white, so its light text
   * sits on white.
   * Expected: the text contrast check rejects the light text.
   */
  test(
    "[TY-V01] Light text on a white background fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openTypography }) => {
      await openTypography("dark-background");
      await page.addStyleTag({
        content:
          ".usa-dark-background { background-color: rgb(255, 255, 255) !important; }",
      });
      await expect(
        expectTextContrastIn(page, "dark-background"),
      ).rejects.toThrow("must contrast at least 4.5:1 with its background");
    },
  );
});
