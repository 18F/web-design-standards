import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-summary-box/fixture.mjs";
import { createMarkupChecks } from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

/**
 * Validate original Twig output and the HTTP response as separately scoped
 * checks. no-missing-references also catches an aria-labelledby value that
 * names no element.
 */
const { expectRuleViolation, expectValidMarkup, expectValidResponse } =
  createMarkupChecks({ "no-missing-references": "error" });

const server = useFixtureServer(startFixtureServer);

/**
 * Each story is checked twice: the original Twig string before any DOM parser
 * can repair it, then the HTTP response the browser tests load.
 */
describe("default variant", () => {
  test("[SB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[SB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("linked configuration", () => {
  test("[SB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("linked"));
  });

  test("[SB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "linked");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a summary box snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a link with two class attributes, which a DOM parser silently
   * reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[SB-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<a class="usa-summary-box__link" class="usa-link" href="#shelter">find shelter</a>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(dom.window.document.querySelector("a").getAttributeNames()).toEqual([
      "class",
      "href",
    ]);
    dom.window.close();
  });

  /**
   * Scenario: the default story rendered twice on one page, so its heading
   * ID appears twice.
   * Expected: validation reports no-dup-id.
   */
  test("[SB-M01] A summary box rendered twice fails validation", async () => {
    const box = await rawMarkupFor("default");
    await expectRuleViolation(`${box}${box}`, "no-dup-id");
  });

  /**
   * Scenario: the default story with its heading ID changed, so the region's
   * aria-labelledby names no element.
   * Expected: validation reports no-missing-references.
   */
  test("[SB-M01] A region labelled by a missing heading fails validation", async () => {
    const box = await rawMarkupFor("default");
    await expectRuleViolation(
      box.replace(
        'id="summary-box-key-information"',
        'id="summary-box-heading"',
      ),
      "no-missing-references",
    );
  });

  test("[SB-M01] A list with non-item children fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-list"><p>Sign up for <a class="usa-summary-box__link" href="#alerts">alerts</a>.</p></ul>',
      "element-permitted-content",
    );
  });

  test("[SB-M01] An implicitly closed item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-list"><li>Find <a class="usa-summary-box__link" href="#shelter">shelter</a><li>Gather supplies</li></ul>',
      "no-implicit-close",
    );
  });
});
