import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-side-navigation/fixture.mjs";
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
  test("[SN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[SN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("one-level variant", () => {
  test("[SN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("one-level"));
  });

  test("[SN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "one-level");
  });
});

describe("two-levels variant", () => {
  test("[SN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("two-levels"));
  });

  test("[SN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "two-levels");
  });
});

describe("three-levels variant", () => {
  test("[SN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("three-levels"));
  });

  test("[SN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "three-levels");
  });
});

describe("grid-container integration", () => {
  test("[SN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "grid-container");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a side navigation snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a link with two class attributes, which a DOM parser silently
   * reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[SN-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<a href="#page" class="usa-current" class="usa-sidenav__link">Page</a>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("a").getAttributeNames()).toEqual([
      "href",
      "class",
    ]);
    dom.window.close();
  });

  test("[SN-M01] An item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<nav aria-label="Side navigation"><li class="usa-sidenav__item"><a href="#page">Page</a></li></nav>',
      "element-permitted-parent",
    );
  });

  test("[SN-M01] A sublist placed directly in its parent list fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-sidenav"><li class="usa-sidenav__item"><a href="#page">Page</a></li><ul class="usa-sidenav__sublist"><li><a href="#child">Child</a></li></ul></ul>',
      "element-permitted-content",
    );
  });

  test("[SN-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-sidenav"><li class="usa-sidenav__item"><a href="#first">First</a><li class="usa-sidenav__item"><a href="#second">Second</a></li></ul>',
      "no-implicit-close",
    );
  });
});
