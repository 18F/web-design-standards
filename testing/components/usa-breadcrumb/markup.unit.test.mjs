import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-breadcrumb/fixture.mjs";
import {
  createMarkupChecks,
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

// The metadata template ends each item with <meta property="position">.
// HTML+RDFa 1.1 makes a meta element with a property attribute flow content,
// as HTML makes one with itemprop, and html5 metadata in html-validate knows
// only itemprop. The metadata integration alone is checked with both
// attributes allowed and keeps every rule.
const metaInBody = (node) =>
  node.hasAttribute("itemprop") || node.hasAttribute("property");
const withRdfa = createMarkupChecks(
  {},
  { elements: [{ meta: { flow: metaInBody, phrasing: metaInBody } }] },
);

// Each shipped story and the metadata template is checked twice: the
// original Twig string before any DOM parser can repair it, then the HTTP
// response the browser tests load.
describe("default variant", () => {
  test("[BC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[BC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("truncate variant", () => {
  test("[BC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("truncate"));
  });

  test("[BC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "truncate");
  });
});

describe("metadata integration", () => {
  test("[BC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await withRdfa.expectValidMarkup(await rawMarkupFor("metadata"));
  });

  test("[BC-M01] The rendered response has valid structure and unique IDs", async () => {
    await withRdfa.expectValidResponse(server.url, "metadata");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a breadcrumb snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a link with two class attributes, which a DOM parser silently
   * reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[BC-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<a href="#home" class="usa-breadcrumb__link" class="usa-current"><span>Home</span></a>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("a").getAttributeNames()).toEqual([
      "href",
      "class",
    ]);
    dom.window.close();
  });

  test("[BC-M01] An item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<nav class="usa-breadcrumb" aria-label="Breadcrumbs"><li class="usa-breadcrumb__list-item"><a href="#home" class="usa-breadcrumb__link"><span>Home</span></a></li></nav>',
      "element-permitted-parent",
    );
  });

  /**
   * Scenario: an item ends with a named meta element, which neither HTML nor
   * HTML+RDFa allows outside the document head, checked with RDFa metadata
   * allowed.
   * Expected: validation still reports element-permitted-content, so allowing
   * RDFa admits only meta elements that carry a property.
   */
  test("[BC-M01] A named meta element in an item fails validation", async () => {
    await withRdfa.expectRuleViolation(
      '<ol class="usa-breadcrumb__list"><li class="usa-breadcrumb__list-item" aria-current="page"><span>Page</span><meta name="position" content="1"></li></ol>',
      "element-permitted-content",
    );
  });

  test("[BC-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ol class="usa-breadcrumb__list"><li class="usa-breadcrumb__list-item"><a href="#home" class="usa-breadcrumb__link"><span>Home</span></a><li class="usa-breadcrumb__list-item" aria-current="page"><span>Page</span></li></ol>',
      "no-implicit-close",
    );
  });
});
