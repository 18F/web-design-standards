import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-prose/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  /**
   * Expected: the Twig output, before any parser repairs it, has no duplicate
   * attribute or ID, no misnested or implicitly closed element and no element
   * outside its permitted parent.
   */
  test("[PR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  /**
   * Scenario: the served page, where the example sits inside a div in the
   * page body.
   * Expected: every element is permitted where it is, including the style
   * element the template ends with.
   */
  test(
    "[PR-M01] The rendered response has valid structure and unique IDs",
    { tags: ["PR-STYLE-ELEMENT-IN-BODY"] },
    async () => {
      await expectValidResponse(server.url, "default");
    },
  );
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
  test("[PR-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw = '<section class="usa-prose" class="measure-3"></section>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("section").getAttributeNames(),
      "Parsed section attributes",
    ).toEqual(["class"]);
    dom.window.close();
  });

  /**
   * Scenario: a style element inside a div, as the template's style element
   * is placed on the served page.
   * Expected: validation reports `element-permitted-content`.
   */
  test("[PR-M01] A style element inside a div fails validation", async () => {
    await expectRuleViolation(
      '<div><section class="usa-prose"><p>Text</p></section><style>p { color: black; }</style></div>',
      "element-permitted-content",
    );
  });

  test("[PR-M01] A list item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<section class="usa-prose"><li>Loose item</li></section>',
      "element-permitted-parent",
    );
  });

  test("[PR-M01] An implicitly closed paragraph fails validation", async () => {
    await expectRuleViolation(
      '<section class="usa-prose"><p>First<p>Second</p></section>',
      "no-implicit-close",
    );
  });

  test("[PR-M01] A missing closing tag fails validation", async () => {
    await expectRuleViolation(
      '<div><section class="usa-prose"><table><tbody></div>',
      "close-order",
    );
  });

  test("[PR-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<h2 id="section">Section heading</h2><h3 id="section">Section of the page</h3>',
      "no-dup-id",
    );
  });
});
