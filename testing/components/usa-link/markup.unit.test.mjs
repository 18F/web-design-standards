import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-link/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * The shipped story is checked twice: the original Twig string before any DOM
 * parser can repair it, then the HTTP response the browser tests load.
 */
describe("default variant", () => {
  test("[LK-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[LK-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("consumer visited example", () => {
  test("[LK-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "visited");
  });
});

describe("consumer long-labels example", () => {
  test("[LK-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "long-labels");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a link snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: an external link with two class attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[LK-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<a class="usa-link" class="usa-link--external" href="https://example.com/">external website</a>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("a").getAttributeNames()).toEqual([
      "class",
      "href",
    ]);
    dom.window.close();
  });

  test("[LK-M01] A link nested in another link fails validation", async () => {
    await expectRuleViolation(
      '<p>This is <a class="usa-link" href="#first">a text <a class="usa-link" href="#second">link</a></a>.</p>',
      "element-permitted-content",
    );
  });

  test("[LK-M01] A paragraph inside a link inside a paragraph fails validation", async () => {
    await expectRuleViolation(
      '<p>This is <a class="usa-link" href="#page"><p>a text link</p></a>.</p>',
      "element-permitted-content",
    );
  });

  test("[LK-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<p><a id="link" class="usa-link" href="#first">First</a> and <a id="link" class="usa-link" href="#second">second</a>.</p>',
      "no-dup-id",
    );
  });
});
