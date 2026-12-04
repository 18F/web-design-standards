import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  rawMarkupFor,
  startFixtureServer,
} from "#components/usa-button-group/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("segmented variant", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("segmented"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "segmented");
  });
});

describe("text-wrapping variant", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("text-wrapping"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "text-wrapping");
  });
});

describe("nested variant", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("nested"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "nested");
  });
});

describe("disabled configuration", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled configuration", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("segmented-disabled configuration", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("segmented-disabled"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "segmented-disabled");
  });
});

describe("segmented-aria-disabled configuration", () => {
  test("[BG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("segmented-aria-disabled"));
  });

  test("[BG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "segmented-aria-disabled");
  });
});

/**
 * Negative controls break one button group rule each and prove validation
 * rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a segment with two type attributes, validated as raw text and
   * then parsed by JSDOM.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single type attribute, so the check must run before parsing.
   */
  test("[BG-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<ul class="usa-button-group"><li class="usa-button-group__item"><button class="usa-button" type="button" type="submit">Map</button></li></ul>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("button").getAttributeNames(),
    ).toEqual(["class", "type"]);
    dom.window.close();
  });

  /**
   * Scenario: two groups with the ID "views".
   * Expected: validation reports `no-dup-id`.
   */
  test("[BG-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-button-group" id="views"></ul><ul class="usa-button-group" id="views"></ul>',
      "no-dup-id",
    );
  });

  /**
   * Scenario: a group item placed directly in a div instead of the list.
   * Expected: validation reports `element-permitted-parent`.
   */
  test("[BG-M01] A group item outside its list fails validation", async () => {
    await expectRuleViolation(
      '<div class="usa-button-group"><li class="usa-button-group__item"><button class="usa-button" type="button">Map</button></li></div>',
      "element-permitted-parent",
    );
  });

  /**
   * Scenario: a button placed directly in the list, with no list item.
   * Expected: validation reports `element-permitted-content`.
   */
  test("[BG-M01] A button directly inside the list fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-button-group"><button class="usa-button" type="button">Map</button></ul>',
      "element-permitted-content",
    );
  });

  /**
   * Scenario: a span opened inside a list item and never closed before the
   * list item closes.
   * Expected: validation reports `close-order`.
   */
  test("[BG-M01] A missing closing tag fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-button-group"><li class="usa-button-group__item"><span><button class="usa-button" type="button">Map</button></li></ul>',
      "close-order",
    );
  });
});
