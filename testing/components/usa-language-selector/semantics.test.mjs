import { describe } from "vitest";
import { test, expect } from "#components/usa-language-selector/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { controlledBy } from "#support/disclosure.mjs";
import {
  example,
  expectListOpen,
  languages,
  linkNames,
  linksFor,
  mobileViewport,
  moreLabel,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Scenario: inspect the role, accessible name and visible text of the button
 * the page shows.
 * Expected: exactly one button carries that name, and it is the visible
 * button, named exactly by the label it shows.
 */
async function expectButtonNamedByLabel(page, label) {
  const button = toggle(page);
  expect(await button.count(), "Visible buttons").toBe(1);
  expect(normalizeSpace(await button.innerText()), "Button text").toBe(label);
  const named = page.getByRole("button", { name: label, exact: true });
  expect(await named.count(), `Buttons named "${label}"`).toBe(1);
  expect(
    await named.evaluate(
      (element, target) => element === target,
      await button.elementHandle(),
    ),
    `The button named "${label}" must be the visible button`,
  ).toBe(true);
}

/**
 * Scenario: on load, compare the button's exposed expanded state with its
 * list's visibility.
 * Expected: the button is collapsed and its list is hidden.
 */
async function expectCollapsedOnLoad(page) {
  await expectListOpen(toggle(page), false);
  expect(
    await page
      .getByRole("button", { name: "Languages", exact: true, expanded: false })
      .count(),
    "Collapsed Languages buttons",
  ).toBe(1);
}

/**
 * Scenario: follow the button's aria-controls in the live document.
 * Expected: it names exactly one element, the list that follows the button in
 * the same list item.
 */
async function expectButtonControlsItsList(page) {
  const reference = await toggle(page).evaluate((button) => {
    const id = button.getAttribute("aria-controls");
    const matches = document.querySelectorAll(`[id="${id}"]`);
    return {
      matches: matches.length,
      follows: button.nextElementSibling === matches[0],
      tag: matches[0]?.tagName,
    };
  });
  expect(reference, "List reference").toEqual({
    matches: 1,
    follows: true,
    tag: "UL",
  });
}

/**
 * Scenario: click the button, click it again, click it a third time, then
 * click the page heading outside the selector.
 * Expected: the clicks open, close and open the list, the outside click
 * closes it, and the exposed expanded state follows each change.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 */
async function expectStateFollowsClicks(page) {
  const button = toggle(page);
  const expectExposed = async (expanded) =>
    expect(
      await page
        .getByRole("button", { name: "Languages", exact: true, expanded })
        .count(),
      `Languages buttons exposed as ${expanded ? "expanded" : "collapsed"}`,
    ).toBe(1);
  for (const open of [true, false, true]) {
    await button.click();
    await expectListOpen(button, open);
    await expectExposed(open);
  }
  await page.getByRole("heading", { name: "Language selector test" }).click();
  await expectListOpen(button, false);
  await expectExposed(false);
}

/**
 * Scenario: open the list and inspect its roles and names.
 * Expected: a list of eight items, each holding one link named by the text it
 * shows: the native name, then the English name, then the link to other
 * languages.
 */
async function expectListOfNamedLinks(page) {
  const button = toggle(page);
  await button.click();
  const list = await controlledBy(button);
  const items = list.getByRole("listitem");
  expect(await items.count(), "List items").toBe(linkNames.length);
  for (const [index, name] of linkNames.entries()) {
    const link = items.nth(index).getByRole("link");
    expect(await link.count(), `Links in item ${index + 1}`).toBe(1);
    expect(
      await items.nth(index).getByRole("link", { name, exact: true }).count(),
      `Item ${index + 1} link named "${name}"`,
    ).toBe(1);
    expect(normalizeSpace(await link.innerText()), `Link ${index + 1}`).toBe(
      name,
    );
  }
}

/**
 * The language each link's native and English names resolve to: the lang of
 * the nearest ancestor that sets one, as a screen reader picks its voice.
 */
const resolvedLanguages = (links) =>
  links.evaluateAll((elements) =>
    elements.map((link) => {
      const native = link.querySelector("strong");
      const walker = document.createTreeWalker(
        link,
        window.NodeFilter.SHOW_TEXT,
      );
      let english = null;
      while (!english && walker.nextNode())
        if (
          walker.currentNode.data.trim() &&
          !walker.currentNode.parentElement.closest("strong")
        )
          english = walker.currentNode;
      const language = (node) =>
        (node?.nodeType === Node.TEXT_NODE ? node.parentElement : node)
          ?.closest("[lang]")
          ?.getAttribute("lang") ?? null;
      return {
        native: native ? language(native) : null,
        english: english ? language(english) : null,
        text: english?.data.trim() ?? null,
      };
    }),
  );

/**
 * Scenario: open the list and resolve the language of each native name.
 * Expected: each native name resolves to its own language.
 */
async function expectNativeNamesInTheirLanguage(page) {
  const button = toggle(page);
  await button.click();
  const resolved = await resolvedLanguages(await linksFor(button));
  expect(
    resolved.slice(0, languages.length).map(({ native }) => native),
    "Native name languages",
  ).toEqual(languages.map(({ lang }) => lang));
}

/**
 * Scenario: open the list and resolve the language of the English name in
 * each link and of the link to other languages.
 * Expected: every English name resolves to English, the page's language, not
 * to the language it names.
 */
async function expectEnglishNamesInEnglish(page) {
  const button = toggle(page);
  await button.click();
  const resolved = await resolvedLanguages(await linksFor(button));
  const english = [
    ...languages.filter(({ english: name }) => name),
    { english: moreLabel },
  ];
  expect(
    resolved
      .filter(({ text }) => text)
      .map(({ text, english: lang }) => ({ text, lang })),
    "English name languages",
  ).toEqual(english.map(({ english: text }) => ({ text, lang: "en" })));
}

/**
 * Scenario: inspect the language of the default story's Español button.
 * Expected: its text resolves to Spanish.
 */
async function expectSpanishButtonInSpanish(page) {
  expect(
    await toggle(page).evaluate((button) =>
      button.querySelector("span")?.closest("[lang]")?.getAttribute("lang"),
    ),
    "Español language",
  ).toBe("es");
  expect(
    normalizeSpace(await toggle(page).locator("[lang=es]").innerText()),
  ).toBe("Español");
}

describe("default variant", () => {
  test("[LN-S01] The button is named by its visible label", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectButtonNamedByLabel(page, "Español");
  });

  test("[LN-S05] The button label resolves to its own language", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("default");
    await expectSpanishButtonInSpanish(page);
  });
});

describe("three-or-more variant", () => {
  test("[LN-S01] The button is named by its visible label", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectButtonNamedByLabel(page, "Languages");
  });

  test("[LN-S02] The button is collapsed with its list hidden on load", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectCollapsedOnLoad(page);
  });

  test("[LN-S03] The button controls the list that follows it", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectButtonControlsItsList(page);
  });

  test("[LN-S04] The expanded state follows clicks on the button and outside it", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectStateFollowsClicks(page);
  });

  test("[LN-S05] Each language name resolves to its own language", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectNativeNamesInTheirLanguage(page);
  });

  /**
   * Scenario: open the three-or-more list and resolve the language of the
   * English name in each link, such as "(Arabic)".
   * Expected: each English name resolves to English, not to the language it
   * names.
   */
  test(
    "[LN-S06] English names in the list resolve to English",
    { tags: ["LN-ENGLISH-NAME-LANGUAGE"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await expectEnglishNamesInEnglish(page);
    },
  );

  test("[LN-S07] The list holds one link per language, named by its text", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("three-or-more");
    await expectListOfNamedLinks(page);
  });
});

describe("unstyled variant", () => {
  test("[LN-S01] The button is named by its visible label", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectButtonNamedByLabel(page, "Languages");
  });

  test("[LN-S02] The button is collapsed with its list hidden on load", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectCollapsedOnLoad(page);
  });

  test("[LN-S03] The button controls the list that follows it", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectButtonControlsItsList(page);
  });

  test("[LN-S04] The expanded state follows clicks on the button and outside it", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectStateFollowsClicks(page);
  });

  test("[LN-S05] Each language name resolves to its own language", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectNativeNamesInTheirLanguage(page);
  });

  /**
   * Scenario: open the unstyled list and resolve the language of the English
   * name in each link.
   * Expected: each English name resolves to English, not to the language it
   * names.
   */
  test(
    "[LN-S06] English names in the list resolve to English",
    { tags: ["LN-ENGLISH-NAME-LANGUAGE"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("unstyled");
      await expectEnglishNamesInEnglish(page);
    },
  );

  test("[LN-S07] The list holds one link per language, named by its text", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("unstyled");
    await expectListOfNamedLinks(page);
  });
});

describe("in-header variant", () => {
  test("[LN-S01] The button is named by its visible label", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectButtonNamedByLabel(page, "Languages");
  });

  test("[LN-S01-mobile] The mobile button is named by its visible label", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectButtonNamedByLabel(page, "Languages");
  });

  test("[LN-S02] The button is collapsed with its list hidden on load", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectCollapsedOnLoad(page);
  });

  test("[LN-S03] The button controls the list that follows it", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectButtonControlsItsList(page);
  });

  test("[LN-S04] The expanded state follows clicks on the button and outside it", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectStateFollowsClicks(page);
  });

  test("[LN-S04-mobile] The mobile expanded state follows clicks on the button and outside it", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectStateFollowsClicks(page);
  });

  test("[LN-S05] Each language name resolves to its own language", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectNativeNamesInTheirLanguage(page);
  });

  /**
   * Scenario: open the in-header example's desktop list and resolve the
   * language of the English name in each link.
   * Expected: each English name resolves to English, not to the language it
   * names.
   */
  test(
    "[LN-S06] English names in the list resolve to English",
    { tags: ["LN-ENGLISH-NAME-LANGUAGE"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("in-header");
      await expectEnglishNamesInEnglish(page);
    },
  );

  test("[LN-S07] The list holds one link per language, named by its text", async ({
    page,
    openLanguageSelector,
  }) => {
    await openLanguageSelector("in-header");
    await expectListOfNamedLinks(page);
  });

  test("[LN-S07-mobile] The mobile list holds one link per language, named by its text", async ({
    page,
    openLanguageSelector,
  }) => {
    await page.setViewportSize(mobileViewport);
    await openLanguageSelector("in-header");
    await expectListOfNamedLinks(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the three-or-more button gets aria-label "Choose".
   * Expected: the name check finds no button named by the visible label.
   */
  test(
    "[LN-S01] A button named apart from its label fails the name check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await toggle(page).evaluate((button) =>
        button.setAttribute("aria-label", "Choose"),
      );
      await expect(expectButtonNamedByLabel(page, "Languages")).rejects.toThrow(
        /Buttons named "Languages"/,
      );
    },
  );

  /**
   * Scenario: the three-or-more list's hidden attribute is removed while the
   * button stays collapsed.
   * Expected: the state check rejects a shown list behind a collapsed button.
   */
  test(
    "[LN-S02] A shown list behind a collapsed button fails the state check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await (
        await controlledBy(toggle(page))
      ).evaluate((list) => {
        list.hidden = false;
      });
      await expect(expectCollapsedOnLoad(page)).rejects.toThrow(
        /Language list state/,
      );
    },
  );

  /**
   * Scenario: the three-or-more button's aria-controls names a missing ID.
   * Expected: the reference check finds no controlled list.
   */
  test(
    "[LN-S03] An aria-controls value that names no list fails the reference check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await toggle(page).evaluate((button) =>
        button.setAttribute("aria-controls", "missing"),
      );
      await expect(expectButtonControlsItsList(page)).rejects.toThrow(
        /List reference/,
      );
    },
  );

  /**
   * Scenario: the Arabic name in the three-or-more list loses its lang
   * attribute.
   * Expected: the language check rejects the Arabic name resolving to
   * English.
   */
  test(
    "[LN-S05] A language name without its lang fails the language check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page
        .locator('#language-options [lang="ar"]')
        .evaluate((span) => span.removeAttribute("lang"));
      await expect(expectNativeNamesInTheirLanguage(page)).rejects.toThrow(
        /Native name languages/,
      );
    },
  );

  /**
   * Scenario: the second link in the three-or-more list gets aria-label
   * "Chinese".
   * Expected: the link name check rejects the link named apart from its text.
   */
  test(
    "[LN-S07] A link named apart from its text fails the link name check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await page
        .locator("#language-options a")
        .nth(1)
        .evaluate((link) => link.setAttribute("aria-label", "Chinese"));
      await expect(expectListOfNamedLinks(page)).rejects.toThrow(
        /Item 2 link named/,
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: in the three-or-more list, each English name is moved out of
   * its lang span, after the span, where it inherits the page's English.
   * Expected: the English name check accepts the corrected markup, so its
   * failure on the shipped markup is the markup's.
   */
  test(
    "[LN-S06] An English name outside the lang span passes the English name check",
    { tags: ["control"] },
    async ({ page, openLanguageSelector }) => {
      await openLanguageSelector("three-or-more");
      await example(page)
        .locator("span[lang]")
        .evaluateAll((spans) => {
          for (const span of spans)
            for (const node of [...span.childNodes])
              if (node.nodeType === Node.TEXT_NODE && node.data.trim())
                span.after(node);
        });
      await expectEnglishNamesInEnglish(page);
    },
  );
});
