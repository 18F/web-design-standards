import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-icon/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: validate the icon gallery's raw markup and its rendered page.
 * Expected: the filter field has one class attribute, so both validate.
 * Source: https://html.spec.whatwg.org/multipage/parsing.html#parse-error-duplicate-attribute
 */
describe(
  "default variant",
  { tags: ["IC-FILTER-FIELD-DUPLICATE-CLASS"] },
  () => {
    test("[IC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
      await expectValidMarkup(await rawMarkupFor("default"));
    });

    test("[IC-M01] The rendered response has valid structure and unique IDs", async () => {
      await expectValidResponse(server.url, "default");
    });
  },
);

/**
 * Scenario: validate the icon sizes story's raw markup and its rendered page.
 * Expected: the table's column headers sit in a row inside the table head,
 * so both validate.
 * Source: https://html.spec.whatwg.org/multipage/tables.html#the-thead-element
 */
describe("sizes variant", { tags: ["IC-SIZES-HEADER-ROW-MISSING"] }, () => {
  test("[IC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("sizes"));
  });

  test("[IC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sizes");
  });
});

describe("consumer standalone example", () => {
  test("[IC-M01-consumer] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "standalone");
  });
});

describe("consumer controls example", () => {
  test("[IC-M01-consumer] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "controls");
  });
});

/**
 * Negative controls break one icon markup rule each and prove validation
 * rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a filter field with two class attributes, which a DOM parser
   * would silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single class attribute.
   */
  test("[IC-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<input class="usa-input" id="icon-filter" class="usa-input" type="text">';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("input").getAttributeNames(),
    ).toEqual(["class", "id", "type"]);
    dom.window.close();
  });

  test("[IC-M01] A header cell outside a table row fails validation", async () => {
    await expectRuleViolation(
      "<table><thead><th>Modifier</th></thead><tbody><tr><td>Icon</td></tr></tbody></table>",
      "element-permitted-content",
    );
  });

  test("[IC-M01-consumer] A duplicate icon title ID fails validation", async () => {
    await expectRuleViolation(
      '<svg class="usa-icon" role="img" aria-labelledby="icon-title"><title id="icon-title">Address</title></svg><svg class="usa-icon" role="img" aria-labelledby="icon-title"><title id="icon-title">Phone</title></svg>',
      "no-dup-id",
    );
  });
});
