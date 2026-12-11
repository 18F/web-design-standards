import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-icon-list/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[IL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[IL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("custom-rich variant", () => {
  test("[IL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("custom-rich"));
  });

  test("[IL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "custom-rich");
  });
});

describe("custom-size variant", () => {
  test("[IL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("custom-size"));
  });

  test("[IL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "custom-size");
  });
});

describe("rich variant", () => {
  test("[IL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("rich"));
  });

  test("[IL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "rich");
  });
});

describe("simple variant", () => {
  test("[IL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("simple"));
  });

  test("[IL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "simple");
  });
});

/**
 * Negative controls break one icon list rule each and prove validation
 * rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: an icon list with two class attributes, which a DOM parser
   * would silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single class attribute.
   */
  test("[IL-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<ul class="usa-icon-list" class="usa-icon-list--primary"></ul>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("ul").getAttributeNames()).toEqual(
      ["class"],
    );
    dom.window.close();
  });

  test("[IL-M01] An icon list item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<div><li class="usa-icon-list__item">Loose item</li></div>',
      "element-permitted-parent",
    );
  });

  test("[IL-M01] An icon placed directly in the list fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-icon-list"><div class="usa-icon-list__icon">Icon</div><li class="usa-icon-list__item">Item</li></ul>',
      "element-permitted-content",
    );
  });

  test("[IL-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-icon-list"><li class="usa-icon-list__item">First<li class="usa-icon-list__item">Second</li></ul>',
      "no-implicit-close",
    );
  });
});
