import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-list/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[LS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[LS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("consumer nested example", () => {
  test("[LS-M01-consumer] Nested lists have valid structure and closing tags", async () => {
    await expectValidResponse(server.url, "nested");
  });
});

/**
 * Negative controls break one list rule each and prove validation rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a list with two class attributes, which a DOM parser would
   * silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single class attribute.
   */
  test("[LS-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw = '<ul class="usa-list" class="usa-list--unstyled"></ul>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("ul").getAttributeNames()).toEqual(
      ["class"],
    );
    dom.window.close();
  });

  test("[LS-M01] An item outside a list fails validation", async () => {
    await expectRuleViolation(
      "<div><li>Loose item</li></div>",
      "element-permitted-parent",
    );
  });

  test("[LS-M01] A list with non-item children fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-list"><p>Not an item</p></ul>',
      "element-permitted-content",
    );
  });

  test("[LS-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-list"><li>First<li>Second</li></ul>',
      "no-implicit-close",
    );
  });

  test("[LS-M01-consumer] A nested list placed directly in its parent list fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-list"><li>Parent</li><ul><li>Nested</li></ul></ul>',
      "element-permitted-content",
    );
  });
});
