import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
  rawPartialMarkup,
} from "#components/usa-typography/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  /**
   * At the top level of the fragment the style element has no parent, so
   * this check cannot see where it lands.
   * Expected: the Twig output, before any parser repairs it, has no duplicate
   * attribute or ID, no misnested or implicitly closed element and no element
   * outside its permitted parent.
   */
  test("[TY-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"), "default");
  });

  /**
   * Scenario: the served page, where the example sits in a div in the page
   * body.
   * Expected: every element is permitted where it is, including the style
   * element the template ends with.
   */
  test(
    "[TY-M01] The rendered response has valid structure and unique IDs",
    { tags: ["TY-STYLE-ELEMENT-IN-BODY"] },
    async () => {
      await expectValidResponse(server.url, "default");
    },
  );
});

describe("headings variant", () => {
  test("[TY-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("headings"), "headings");
  });

  /**
   * Scenario: the served page, where the example sits in a div in the page
   * body.
   * Expected: every element is permitted where it is, including the style
   * element the template ends with.
   */
  test(
    "[TY-M01] The rendered response has valid structure and unique IDs",
    { tags: ["TY-STYLE-ELEMENT-IN-BODY"] },
    async () => {
      await expectValidResponse(server.url, "headings");
    },
  );
});

describe("line-length variant", () => {
  test("[TY-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("line-length"), "line-length");
  });

  test("[TY-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "line-length");
  });
});

describe("line length partial", () => {
  /**
   * Expected: the type setting package's line length partial, which no
   * template includes and the fixture keeps identical to the line length
   * template, is valid before DOM parsing.
   */
  test("[TY-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawPartialMarkup(), "line length partial");
  });
});

describe("spacing variant", () => {
  test("[TY-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("spacing"), "spacing");
  });

  test("[TY-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "spacing");
  });
});

describe("fonts variant", () => {
  /**
   * Scenario: the fonts template rendered with its story's two typefaces,
   * before any parser repairs it.
   * Expected: no duplicate attribute or ID, no misnested or implicitly closed
   * element and no element outside its permitted parent or content.
   */
  test(
    "[TY-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing",
    { tags: ["TY-FONT-HEADING-TT-ELEMENT"] },
    async () => {
      await expectValidMarkup(await rawMarkupFor("fonts"), "fonts");
    },
  );

  /**
   * Scenario: the served page, where the example sits in a div in the page
   * body.
   * Expected: every element is permitted where it is, including the style
   * element the template ends with and the font family class in each
   * heading.
   */
  test(
    "[TY-M01] The rendered response has valid structure and unique IDs",
    { tags: ["TY-STYLE-ELEMENT-IN-BODY", "TY-FONT-HEADING-TT-ELEMENT"] },
    async () => {
      await expectValidResponse(server.url, "fonts");
    },
  );
});

describe("consumer display example", () => {
  test("[TY-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "display");
  });
});

describe("consumer dark background example", () => {
  test("[TY-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "dark-background");
  });
});

/**
 * Negative controls break one parsing rule each and prove validation rejects
 * it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a prose section with two class attributes, which a DOM parser
   * would silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single class attribute.
   */
  test("[TY-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw = '<section class="usa-prose" class="measure-3"></section>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    try {
      expect(
        dom.window.document.querySelector("section").getAttributeNames(),
        "Parsed section attributes",
      ).toEqual(["class"]);
    } finally {
      dom.window.close();
    }
  });

  /**
   * Scenario: a style element inside a div, where the served page places the
   * template's style element.
   * Expected: validation reports `element-permitted-content`.
   */
  test("[TY-M01] A style element inside a div fails validation", async () => {
    await expectRuleViolation(
      '<div><section class="usa-prose"><p>Text</p></section><style>p { color: black; }</style></div>',
      "element-permitted-content",
    );
  });

  /**
   * Scenario: a heading that shows a class name in a tt element, as the fonts
   * template does.
   * Expected: validation reports `element-permitted-content`.
   */
  test("[TY-M01-template] A tt element inside a heading fails validation", async () => {
    await expectRuleViolation(
      '<h4 class="usa-heading-alt">Source Sans Pro (<tt>.font-family-sans</tt>)</h4>',
      "element-permitted-content",
    );
  });

  test("[TY-M01] A list item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<section class="usa-prose"><li>Loose item</li></section>',
      "element-permitted-parent",
    );
  });

  test("[TY-M01] An implicitly closed paragraph fails validation", async () => {
    await expectRuleViolation(
      '<section class="usa-prose"><p>First<p>Second</p></section>',
      "no-implicit-close",
    );
  });

  test("[TY-M01] A table cell closed out of order fails validation", async () => {
    await expectRuleViolation(
      "<table><tbody><tr><td><strong>1776</td></strong></tr></tbody></table>",
      "close-order",
    );
  });
});
