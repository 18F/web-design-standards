import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-card/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[CD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[CD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("flag variant", () => {
  test("[CD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("flag"));
  });

  test("[CD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "flag");
  });
});

describe("media variant", () => {
  test("[CD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("media"));
  });

  test("[CD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "media");
  });
});

/**
 * Scenario: validate the test pattern's raw markup and its rendered page.
 * Expected: the first card's paragraphs and the second card's list stand in
 * the card body, not inside the paragraph the template wraps around the
 * content, so both validate.
 */
describe("test variant", { tags: ["CD-BODY-PARAGRAPH-NESTING"] }, () => {
  test("[CD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("test"));
  });

  test("[CD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "test");
  });
});

/**
 * Negative controls break one card markup rule each and prove validation
 * rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a card body paragraph holding a list, which a DOM parser
   * silently splits into an empty paragraph and a list beside it.
   * Expected: validation of the raw markup reports `no-implicit-close`, and
   * JSDOM leaves the list outside every paragraph.
   */
  test("[CD-M01-template] A list nested in a card body paragraph fails validation", async () => {
    const raw =
      '<div class="usa-card__body"><p>Intro: <ol class="usa-list"><li>Item</li></ol></p></div>';
    await expectRuleViolation(raw, "no-implicit-close");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("p ol")).toBeNull();
    dom.window.close();
  });

  test("[CD-M01] A stray paragraph end tag fails validation", async () => {
    await expectRuleViolation(
      '<div class="usa-card__body"><p></p><p>Text</p></p></div>',
      "close-order",
    );
  });

  test("[CD-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<h2 class="usa-card__heading" id="card-1">Card</h2><h2 class="usa-card__heading" id="card-1">Card with Media</h2>',
      "no-dup-id",
    );
  });

  test("[CD-M01-template] A card list item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<div class="usa-card-group"><li class="usa-card">Card</li></div>',
      "element-permitted-parent",
    );
  });
});
