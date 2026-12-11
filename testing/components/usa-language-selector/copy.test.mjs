import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  languages,
  linksFor,
  mobileViewport,
  moreLabel,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/** English names of languages, for the gloss each link must start with. */
const englishNames = new Intl.DisplayNames(["en"], { type: "language" });

/**
 * Scenario: read the button and every link in the story's literal copy, with
 * each link's lang attribute.
 * Expected: the button reads "Languages"; each language link names the
 * language its lang attribute declares, in English after the native name
 * unless the language is English; the last link reads "Selected content in
 * additional languages".
 */
async function expectLabelsNameLanguages(page) {
  const button = toggle(page);
  expect(normalizeSpace(await button.textContent())).toBe("Languages");
  const links = await linksFor(button);
  expect(await links.count(), "Links in the list").toBe(languages.length + 1);
  for (const [index, { lang }] of languages.entries()) {
    const link = links.nth(index);
    const tag = await link.locator("[lang]").getAttribute("lang");
    expect(tag, `Link ${index + 1} lang`).toBe(lang);
    const text = normalizeSpace(await link.textContent());
    const english = englishNames.of(tag);
    if (tag === "en") expect(text).toBe(english);
    else
      expect(text, `Link ${index + 1} English name`).toMatch(
        new RegExp(`\\(${english}\\b`),
      );
  }
  expect(normalizeSpace(await links.last().textContent())).toBe(moreLabel);
}

describe("default variant", () => {
  test(
    "[LN-C01] The button names the language it offers in that language",
    { tags: ["reviewed-copy"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("default");
      const button = toggle(page);
      const tag = await button.locator("[lang]").getAttribute("lang");
      expect(tag).toBe("es");
      expect(normalizeSpace(await button.textContent())).toBe(
        new Intl.DisplayNames([tag], { type: "language" })
          .of(tag)
          .replace(/^./, (letter) => letter.toLocaleUpperCase(tag)),
      );
    },
  );
});

describe("three-or-more variant", () => {
  test(
    "[LN-C02] The button and links name the languages on offer",
    { tags: ["reviewed-copy"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await expectLabelsNameLanguages(page);
    },
  );
});

describe("unstyled variant", () => {
  test(
    "[LN-C02] The button and links name the languages on offer",
    { tags: ["reviewed-copy"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("unstyled");
      await expectLabelsNameLanguages(page);
    },
  );
});

describe("in-header variant", () => {
  test(
    "[LN-C02] The button and links name the languages on offer",
    { tags: ["reviewed-copy"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("in-header");
      await expectLabelsNameLanguages(page);
    },
  );

  test(
    "[LN-C02-mobile] The mobile button and links name the languages on offer",
    { tags: ["reviewed-copy"] },
    async ({ page, openLanguageSelector }) => {
      await page.setViewportSize(mobileViewport);
      await openLanguageSelector("in-header");
      await expectLabelsNameLanguages(page);
    },
  );
});
