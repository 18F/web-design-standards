import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { layouts, links } from "#components/usa-collection/collection.mjs";

/**
 * Scenario: read each title link's text and aria-label in the story's
 * literal copy.
 * Expected: every title link is named by its visible title alone, which
 * names the article it opens without the description around it.
 */
async function expectTitlesNameArticles(page, variant) {
  const titles = await page
    .locator(links)
    .evaluateAll((elements) => elements.map((link) => link.textContent));
  expect(titles.map(normalizeSpace), "Title link text").toEqual(
    layouts[variant].map(({ title }) => title),
  );
  for (const [index, { title }] of layouts[variant].entries())
    expect(
      await page.locator(links).nth(index).getAttribute("aria-label"),
      `The title link "${title}" must be named by its title`,
    ).toBeNull();
}

/**
 * Scenario: read the aria-label of each list inside the items.
 * Expected: an item's author, date and source list is named "More
 * information" and its tag list "Topics", in item order.
 */
async function expectMetaListNames(page, variant) {
  const names = await page
    .locator(".usa-collection__meta")
    .evaluateAll((lists) =>
      lists.map((list) => list.getAttribute("aria-label")),
    );
  expect(names, "Item list names").toEqual(
    layouts[variant].flatMap(({ details, topics }) => [
      ...(details ? ["More information"] : []),
      ...(topics ? ["Topics"] : []),
    ]),
  );
}

describe("default variant", () => {
  test(
    "[CL-C01] Each title link is named by the title of its article",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("default");
      await expectTitlesNameArticles(page, "default");
    },
  );

  test(
    "[CL-C02] The author and date lists are named More information and the tag lists Topics",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("default");
      await expectMetaListNames(page, "default");
    },
  );
});

describe("fancy-date variant", () => {
  test(
    "[CL-C01] Each title link is named by the title of its article",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("fancy-date");
      await expectTitlesNameArticles(page, "fancy-date");
    },
  );
});

describe("media variant", () => {
  test(
    "[CL-C01] Each title link is named by the title of its article",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("media");
      await expectTitlesNameArticles(page, "media");
    },
  );

  test(
    "[CL-C02] The author and date lists are named More information and the tag lists Topics",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("media");
      await expectMetaListNames(page, "media");
    },
  );

  /**
   * Scenario: read the alt attribute of each picture.
   * Expected: each gives its picture's subject in words that match its
   * article: the President's Award, women-owned small business contracts
   * and the September 2020 updates.
   */
  test(
    "[CL-C03] Each picture's alt text names what the picture shows",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("media");
      const alts = await page
        .locator(".usa-collection__img")
        .evaluateAll((images) =>
          images.map((image) => image.getAttribute("alt")),
        );
      expect(alts, "Picture alt text").toEqual(
        layouts.media.map(({ picture }) => picture),
      );
    },
  );
});

describe("only-headers variant", () => {
  test(
    "[CL-C01] Each title link is named by the title of its article",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("only-headers");
      await expectTitlesNameArticles(page, "only-headers");
    },
  );

  test(
    "[CL-C02] The source lists are named More information",
    { tags: ["reviewed-copy"] },
    async ({ page, openCollection }) => {
      await openCollection("only-headers");
      await expectMetaListNames(page, "only-headers");
    },
  );
});
