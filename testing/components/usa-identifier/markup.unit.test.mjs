import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-identifier/fixture.mjs";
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
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("default-spanish variant", () => {
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default-spanish"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default-spanish");
  });
});

describe("multiple-logos variant", () => {
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("multiple-logos"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "multiple-logos");
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("multiple-logos-spanish"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "multiple-logos-spanish");
  });
});

describe("no-logos variant", () => {
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("no-logos"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "no-logos");
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("no-logos-spanish"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "no-logos-spanish");
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("taxpayer-disclaimer"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "taxpayer-disclaimer");
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("taxpayer-disclaimer-spanish"));
  });

  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "taxpayer-disclaimer-spanish");
  });
});

describe("sticky-header integration", () => {
  test("[ID-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sticky-header");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: an identifier snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a logo link with two class attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[ID-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<a href="#agency" class="usa-identifier__logo" class="usa-link"><img src="logo.svg" alt="Agency logo"></a>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("a").getAttributeNames()).toEqual([
      "href",
      "class",
    ]);
    dom.window.close();
  });

  test("[ID-M01] A required link item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<nav aria-label="Important links"><li class="usa-identifier__required-links-item"><a href="#about">About</a></li></nav>',
      "element-permitted-parent",
    );
  });

  test("[ID-M01] A link placed directly in the required links list fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-identifier__required-links-list"><a href="#about" class="usa-identifier__required-link usa-link">About</a></ul>',
      "element-permitted-content",
    );
  });

  test("[ID-M01] An implicitly closed required link item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-identifier__required-links-list"><li class="usa-identifier__required-links-item"><a href="#about">About</a><li class="usa-identifier__required-links-item"><a href="#privacy">Privacy</a></li></ul>',
      "no-implicit-close",
    );
  });
});
