import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  rawMarkupFor,
  startFixtureServer,
} from "#components/usa-in-page-navigation/fixture.mjs";
import {
  createMarkupChecks,
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

// The custom header selector story opens its instructions with a paragraph
// that a list ends implicitly. HTML allows that end, and no-implicit-close is
// the project's stricter convention, so that story alone is checked without
// it and keeps every other rule.
const withImplicitParagraphEnd = createMarkupChecks({
  "no-implicit-close": "off",
});

// Each shipped story is checked twice: the original Twig string before any DOM
// parser can repair it, then the HTTP response the browser tests load.
describe("default variant", () => {
  test("[IP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[IP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("custom content selector variant", () => {
  test("[IP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("custom-content-selector"));
  });

  test("[IP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "custom-content-selector");
  });
});

describe("custom header selector variant", () => {
  test("[IP-M01-template] Original Twig markup has valid structure and unique IDs apart from a paragraph end", async () => {
    await withImplicitParagraphEnd.expectValidMarkup(
      await rawMarkupFor("custom-header-selector"),
    );
  });

  test("[IP-M01] The rendered response has valid structure and unique IDs apart from a paragraph end", async () => {
    await withImplicitParagraphEnd.expectValidResponse(
      server.url,
      "custom-header-selector",
    );
  });
});

describe("hidden headers variant", () => {
  test("[IP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("hidden-headers"));
  });

  test("[IP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "hidden-headers");
  });
});

describe("minimum headers variant", () => {
  test("[IP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("minimum-headers"));
  });

  test("[IP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "minimum-headers");
  });
});

describe("nested headers variant", () => {
  test("[IP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("nested-headers"));
  });

  test("[IP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "nested-headers");
  });
});

describe("below minimum configuration", () => {
  test("[IP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("below-minimum"));
  });

  test("[IP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "below-minimum");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: an in-page navigation snippet, or the default story, with one
 * broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: an aside with two data-scroll-offset attributes, which a DOM
   * parser silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[IP-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<aside class="usa-in-page-nav" data-scroll-offset="0" data-scroll-offset="96"></aside>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("aside").getAttributeNames(),
    ).toEqual(["class", "data-scroll-offset"]);
    dom.window.close();
  });

  /**
   * Scenario: validate the custom header selector story with the full
   * project rules, including no-implicit-close.
   * Expected: validation reports the paragraph that its list ends
   * implicitly, the one rule that story's checks leave out.
   */
  test("[IP-M01-template] A story paragraph ended by a list fails validation", async () => {
    await expectRuleViolation(
      await rawMarkupFor("custom-header-selector"),
      "no-implicit-close",
    );
  });

  test("[IP-M01-template] A navigation rendered twice fails validation", async () => {
    const markup = await rawMarkupFor("default");
    await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
  });

  test("[IP-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<h2 id="section">Section</h2><h2 id="section">Section</h2>',
      "no-dup-id",
    );
  });

  test("[IP-M01] Invalid nesting fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-in-page-nav__list"><div>Section</div></ul>',
      "element-permitted-content",
    );
  });

  test("[IP-M01] A missing closing tag fails validation", async () => {
    await expectRuleViolation(
      '<nav aria-label="On this page"><ul><li>Section</li></ul>',
      "close-order",
    );
  });
});
