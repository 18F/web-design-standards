import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-site-alert/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[SA-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[SA-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("info variant", () => {
  test("[SA-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("info"));
  });

  test("[SA-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "info");
  });
});

describe("emergency variant", () => {
  test("[SA-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("emergency"));
  });

  test("[SA-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "emergency");
  });
});

describe("emergency-list variant", () => {
  test("[SA-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("emergency-list"));
  });

  test("[SA-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "emergency-list");
  });
});

describe("emergency-no-header variant", () => {
  test("[SA-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("emergency-no-header"));
  });

  test("[SA-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "emergency-no-header");
  });
});

describe("emergency-no-icon variant", () => {
  test("[SA-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("emergency-no-icon"));
  });

  test("[SA-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "emergency-no-icon");
  });
});

describe("emergency-slim variant", () => {
  test("[SA-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("emergency-slim"));
  });

  test("[SA-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "emergency-slim");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a site alert snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a region with two aria-label attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[SA-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<section class="usa-site-alert" aria-label="Site alert" aria-label="Alert"><p>Text</p></section>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("section").getAttributeNames(),
      "Parsed region attributes",
    ).toEqual(["class", "aria-label"]);
    dom.window.close();
  });

  /**
   * Scenario: a list item placed straight in the alert body, with no list
   * around it.
   * Expected: validation reports element-permitted-parent.
   */
  test("[SA-M01] A list item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<div class="usa-alert__body"><li>Item</li></div>',
      "element-permitted-parent",
    );
  });

  /**
   * Scenario: a link inside the message whose label holds a second link.
   * Expected: validation reports element-permitted-content.
   */
  test("[SA-M01] A link nested in another link fails validation", async () => {
    await expectRuleViolation(
      '<p class="usa-alert__text">Text with <a class="usa-link" href="#outer">an <a href="#inner">inner</a> link</a>.</p>',
      "element-permitted-content",
    );
  });

  /**
   * Scenario: a list whose first item has no end tag, so the next item's
   * start tag closes it.
   * Expected: validation reports no-implicit-close.
   */
  test("[SA-M01] An implicitly closed list item fails validation", async () => {
    await expectRuleViolation(
      '<ul class="usa-list"><li>First<li>Second</li></ul>',
      "no-implicit-close",
    );
  });
});
