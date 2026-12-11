import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-process-list/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[PL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[PL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("custom-sizing variant", () => {
  test("[PL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("custom-sizing"));
  });

  test("[PL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "custom-sizing");
  });
});

describe("no-text variant", () => {
  test("[PL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("no-text"));
  });

  test("[PL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "no-text");
  });
});

/**
 * Negative controls break one process list rule each and prove validation
 * rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a process list with two class attributes, which a DOM parser
   * would silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single class attribute.
   */
  test("[PL-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<ol class="usa-process-list" class="usa-process-list--wide"></ol>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("ol").getAttributeNames()).toEqual(
      ["class"],
    );
    dom.window.close();
  });

  test("[PL-M01] A step outside its list fails validation", async () => {
    await expectRuleViolation(
      '<div><li class="usa-process-list__item">Loose step</li></div>',
      "element-permitted-parent",
    );
  });

  test("[PL-M01] A step heading placed directly in the list fails validation", async () => {
    await expectRuleViolation(
      '<ol class="usa-process-list"><h4 class="usa-process-list__heading">Not a step</h4></ol>',
      "element-permitted-content",
    );
  });

  test("[PL-M01] An implicitly closed step fails validation", async () => {
    await expectRuleViolation(
      '<ol class="usa-process-list"><li class="usa-process-list__item">First<li class="usa-process-list__item">Second</li></ol>',
      "no-implicit-close",
    );
  });
});
