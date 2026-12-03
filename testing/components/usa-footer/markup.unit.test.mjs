import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-footer/fixture.mjs";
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
  test("[FT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[FT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("big variant", () => {
  test("[FT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("big"));
  });

  test("[FT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "big");
  });
});

describe("slim variant", () => {
  test("[FT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("slim"));
  });

  test("[FT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "slim");
  });
});

describe("consumer sign-up example", () => {
  test("[FT-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "signup");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a footer snippet, or the big story, with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a footer navigation with two aria-label attributes, which a DOM
   * parser silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[FT-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<nav class="usa-footer__nav" aria-label="Footer navigation" aria-label="Footer">Links</nav>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("nav").getAttributeNames(),
    ).toEqual(["class", "aria-label"]);
    dom.window.close();
  });

  test("[FT-M01-template] A big footer rendered twice fails validation", async () => {
    const markup = await rawMarkupFor("big");
    await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
  });

  test("[FT-M01] A link item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<nav aria-label="Footer navigation"><li class="usa-footer__secondary-link"><a href="#page">Page</a></li></nav>',
      "element-permitted-parent",
    );
  });

  test("[FT-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-list--unstyled"><li class="usa-footer__secondary-link"><a href="#first">First</a><li class="usa-footer__secondary-link"><a href="#second">Second</a></li></ul>',
      "no-implicit-close",
    );
  });
});
