import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-pagination/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

// Each shipped story is checked twice: the original Twig string before any DOM
// parser can repair it, then the HTTP response the browser tests load.

describe("default variant", () => {
  test("[PG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("unbounded variant", () => {
  test("[PG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("unbounded"));
  });

  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "unbounded");
  });
});

describe("buttons variant", () => {
  test("[PG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("buttons"));
  });

  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "buttons");
  });
});

describe("spanish variant", () => {
  test("[PG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("spanish"));
  });

  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "spanish");
  });
});

describe("spanish-unbounded variant", () => {
  test("[PG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("spanish-unbounded"));
  });

  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "spanish-unbounded");
  });
});

describe("test variant", () => {
  test("[PG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("test"));
  });

  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "test");
  });
});

describe("test-elements variant", () => {
  test("[PG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("test-elements"));
  });

  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "test-elements");
  });
});

describe("consumer status example", () => {
  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "status");
  });
});

describe("consumer spanish wrapper example", () => {
  test("[PG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "spanish-wrapper");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a pagination snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a page link with two aria-label attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[PG-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<a href="#page-2" aria-label="Page 2" aria-label="Page 3">2</a>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("a").getAttributeNames()).toEqual([
      "href",
      "aria-label",
    ]);
    dom.window.close();
  });

  test("[PG-M01] An item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<nav aria-label="Pagination"><li class="usa-pagination__item"><a href="#page-1" aria-label="Page 1">1</a></li></nav>',
      "element-permitted-parent",
    );
  });

  test("[PG-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-pagination__list"><li class="usa-pagination__item"><a href="#page-1" aria-label="Page 1">1</a><li class="usa-pagination__item"><a href="#page-2" aria-label="Page 2">2</a></li></ul>',
      "no-implicit-close",
    );
  });
});
