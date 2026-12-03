import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-header/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

// Validate original Twig output and the HTTP response as separately scoped checks.

const server = useFixtureServer(startFixtureServer);

// Each shipped story is checked twice: the original Twig string before any DOM
// parser can repair it, then the HTTP response the browser tests load.
describe("default variant", () => {
  test("[HD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[HD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("megamenu variant", () => {
  test("[HD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("megamenu"));
  });

  test("[HD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "megamenu");
  });
});

describe("extended variant", () => {
  test("[HD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("extended"));
  });

  test("[HD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "extended");
  });
});

describe("extended megamenu variant", () => {
  test("[HD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("extended-megamenu"));
  });

  test("[HD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "extended-megamenu");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a header snippet, or the default story, with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a button with two aria-expanded attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[HD-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<button type="button" aria-expanded="false" aria-expanded="true">Section</button>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("button").getAttributeNames(),
    ).toEqual(["type", "aria-expanded"]);
    dom.window.close();
  });

  test("[HD-M01-template] A header rendered twice fails validation", async () => {
    const markup = await rawMarkupFor("default");
    await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
  });

  test("[HD-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<ul id="nav-section"></ul><ul id="nav-section"></ul>',
      "no-dup-id",
    );
  });

  test("[HD-M01] Invalid nesting fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-nav__primary"><div>Section</div></ul>',
      "element-permitted-content",
    );
  });

  test("[HD-M01] A missing closing tag fails validation", async () => {
    await expectRuleViolation(
      '<nav aria-label="Primary navigation"><ul><li>Section</li></ul>',
      "close-order",
    );
  });
});
