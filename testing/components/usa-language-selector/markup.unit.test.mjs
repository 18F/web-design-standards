import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-language-selector/fixture.mjs";
import { createMarkupChecks } from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

/**
 * Validate original Twig output and the HTTP response as separately scoped
 * checks. no-missing-references also catches an aria-controls value that names
 * no element.
 */
const { expectRuleViolation, expectValidMarkup, expectValidResponse } =
  createMarkupChecks({ "no-missing-references": "error" });

const server = useFixtureServer(startFixtureServer);

/** English names of languages, to tell a known subtag from an unknown one. */
const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

/**
 * Scenario: parse the original Twig output and follow each language button's
 * aria-controls.
 * Expected: it names exactly one element, a list that directly follows the
 * button in the same item, and no two buttons share a list. Returns the
 * problems found.
 */
function listReferenceProblems(html) {
  const dom = new JSDOM(html);
  try {
    const { document } = dom.window;
    const problems = [];
    const buttons = [...document.querySelectorAll(".usa-language__link")];
    if (!buttons.length) problems.push("No language buttons");
    const controlled = buttons.map((button) =>
      button.getAttribute("aria-controls"),
    );
    if (new Set(controlled).size !== controlled.length)
      problems.push(`Buttons share a list: ${controlled.join(", ")}`);
    for (const [index, id] of controlled.entries()) {
      const matches = document.querySelectorAll(`[id="${id}"]`);
      if (matches.length !== 1)
        problems.push(`Button ${index + 1} names ${matches.length} elements`);
      else if (
        buttons[index].nextElementSibling !== matches[0] ||
        matches[0].tagName !== "UL"
      )
        problems.push(`List ${id} does not directly follow its button`);
    }
    return problems;
  } finally {
    dom.window.close();
  }
}

/**
 * Scenario: parse the original Twig output and read every lang attribute.
 * Expected: at least one is present, and each is a well-formed language tag
 * whose primary subtag is a language with an English name. Returns the
 * problems found.
 */
function languageTagProblems(html) {
  const dom = new JSDOM(html);
  try {
    const problems = [];
    const tags = [...dom.window.document.querySelectorAll("[lang]")].map(
      (element) => element.getAttribute("lang"),
    );
    if (!tags.length) problems.push("No lang attributes");
    for (const tag of tags) {
      let primary;
      try {
        primary = new Intl.Locale(tag).language;
      } catch {
        problems.push(`"${tag}" is not a well-formed language tag`);
        continue;
      }
      if (languageNames.of(primary) === primary)
        problems.push(`"${tag}" names no known language`);
    }
    return problems;
  } finally {
    dom.window.close();
  }
}

describe("default variant", () => {
  test("[LN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[LN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });

  test("[LN-M03] Every lang attribute names a known language", async () => {
    expect(
      languageTagProblems(await rawMarkupFor("default")),
      "Language tag problems",
    ).toEqual([]);
  });
});

describe("three-or-more variant", () => {
  test("[LN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("three-or-more"));
  });

  test("[LN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "three-or-more");
  });

  test("[LN-M02] Each button controls one unique list that directly follows it", async () => {
    expect(
      listReferenceProblems(await rawMarkupFor("three-or-more")),
      "List reference problems",
    ).toEqual([]);
  });

  test("[LN-M03] Every lang attribute names a known language", async () => {
    expect(
      languageTagProblems(await rawMarkupFor("three-or-more")),
      "Language tag problems",
    ).toEqual([]);
  });
});

describe("unstyled variant", () => {
  test("[LN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("unstyled"));
  });

  test("[LN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "unstyled");
  });

  test("[LN-M02] Each button controls one unique list that directly follows it", async () => {
    expect(
      listReferenceProblems(await rawMarkupFor("unstyled")),
      "List reference problems",
    ).toEqual([]);
  });

  test("[LN-M03] Every lang attribute names a known language", async () => {
    expect(
      languageTagProblems(await rawMarkupFor("unstyled")),
      "Language tag problems",
    ).toEqual([]);
  });
});

describe("in-header variant", () => {
  test("[LN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("in-header"));
  });

  test("[LN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "in-header");
  });

  test("[LN-M02] Each button controls one unique list that directly follows it", async () => {
    expect(
      listReferenceProblems(await rawMarkupFor("in-header")),
      "List reference problems",
    ).toEqual([]);
  });

  test("[LN-M03] Every lang attribute names a known language", async () => {
    expect(
      languageTagProblems(await rawMarkupFor("in-header")),
      "Language tag problems",
    ).toEqual([]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: a button with two aria-controls attributes, validated as raw
   * text and then parsed by JSDOM.
   * Expected: validation rejects the duplicate attribute, which JSDOM would
   * silently drop.
   */
  test(
    "[LN-M01-template] A duplicate attribute that parsing would drop fails validation",
    { tags: ["control"] },
    async () => {
      const raw =
        '<button type="button" aria-controls="language-options" aria-controls="other">Languages</button><ul id="language-options"></ul><ul id="other"></ul>';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("button").getAttributeNames(),
        "Parsed button attributes",
      ).toEqual(["type", "aria-controls"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: the three-or-more story rendered twice on one page.
   * Expected: validation rejects the repeated list ID.
   */
  test(
    "[LN-M01] A selector rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("three-or-more");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );

  /**
   * Scenario: a div directly inside the language list.
   * Expected: validation rejects the list's content.
   */
  test(
    "[LN-M01] A div inside the language list fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<ul class="usa-language__submenu"><div>Español</div></ul>',
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a button whose aria-controls names no element.
   * Expected: validation rejects the missing reference.
   */
  test(
    "[LN-M01] An aria-controls value that names nothing fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<button type="button" aria-controls="language-options">Languages</button>',
        "no-missing-references",
      );
    },
  );

  /**
   * Scenario: the three-or-more story with its list moved before its button.
   * Expected: the reference check rejects the list that no longer follows
   * the button.
   */
  test(
    "[LN-M02] A list that does not follow its button fails the reference check",
    { tags: ["control"] },
    async () => {
      const dom = new JSDOM(await rawMarkupFor("three-or-more"));
      const list = dom.window.document.querySelector("#language-options");
      list.parentElement.prepend(list);
      const html = dom.serialize();
      dom.window.close();
      expect(listReferenceProblems(html)).toEqual([
        "List language-options does not directly follow its button",
      ]);
    },
  );

  /**
   * Scenario: the three-or-more story with its Spanish link's lang changed to
   * the unassigned subtag "qqq" and its French link's to "fr_FR".
   * Expected: the language tag check rejects both values.
   */
  test(
    "[LN-M03] An unknown or malformed lang value fails the language tag check",
    { tags: ["control"] },
    async () => {
      const html = (await rawMarkupFor("three-or-more"))
        .replace('lang="es"', 'lang="qqq"')
        .replace('lang="fr"', 'lang="fr_FR"');
      expect(languageTagProblems(html)).toEqual([
        '"qqq" names no known language',
        '"fr_FR" is not a well-formed language tag',
      ]);
    },
  );
});
