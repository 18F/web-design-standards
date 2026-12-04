import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-collection/fixture.mjs";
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
  test("[CL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[CL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("fancy-date variant", () => {
  test("[CL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("fancy-date"));
  });

  test("[CL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "fancy-date");
  });
});

describe("media variant", () => {
  test("[CL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("media"));
  });

  test("[CL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "media");
  });
});

describe("only-headers variant", () => {
  test("[CL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("only-headers"));
  });

  test("[CL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "only-headers");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a collection snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a title link with two class attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[CL-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<a class="usa-link" href="#gears" class="usa-link--external">Gears</a>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("a").getAttributeNames()).toEqual([
      "class",
      "href",
    ]);
    dom.window.close();
  });

  test("[CL-M01] An item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<div class="usa-collection"><li class="usa-collection__item"><h3 class="usa-collection__heading"><a href="#gears">Gears</a></h3></li></div>',
      "element-permitted-parent",
    );
  });

  test("[CL-M01] An item that is not a list item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-collection"><div class="usa-collection__item"><h3 class="usa-collection__heading"><a href="#gears">Gears</a></h3></div></ul>',
      "element-permitted-content",
    );
  });

  test("[CL-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-collection"><li class="usa-collection__item"><h3 class="usa-collection__heading"><a href="#first">First</a></h3><li class="usa-collection__item"><h3 class="usa-collection__heading"><a href="#second">Second</a></h3></li></ul>',
      "no-implicit-close",
    );
  });
});
