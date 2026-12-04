import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-tooltip/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[TT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[TT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("utility variant", () => {
  test("[TT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("utility"));
  });

  test("[TT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "utility");
  });
});

/**
 * Scenario: validate the footer and utility test pattern's raw markup and
 * its rendered page.
 * Expected: each scenario list stands outside a paragraph and the Show on
 * Right button has one title attribute, so both validate.
 */
describe(
  "test pattern",
  { tags: ["TT-SCENARIO-LIST-NESTING", "TT-RIGHT-BUTTON-DUPLICATE-TITLE"] },
  () => {
    test("[TT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
      await expectValidMarkup(await rawMarkupFor("test"));
    });

    test("[TT-M01] The rendered response has valid structure and unique IDs", async () => {
      await expectValidResponse(server.url, "test");
    });
  },
);

/**
 * Scenario: validate the no-wrapper test pattern's raw markup and its
 * rendered page.
 * Expected: the Show on bottom link ends with its own end tag, so both
 * validate.
 */
describe(
  "no-wrapper test pattern",
  { tags: ["TT-NO-WRAPPER-LINK-UNCLOSED"] },
  () => {
    test("[TT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
      await expectValidMarkup(await rawMarkupFor("no-wrapper"));
    });

    test("[TT-M01] The rendered response has valid structure and unique IDs", async () => {
      await expectValidResponse(server.url, "no-wrapper");
    });
  },
);

describe("non-button test pattern", () => {
  test("[TT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("non-button"));
  });

  test("[TT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "non-button");
  });
});

/**
 * Negative controls break one tooltip markup rule each and prove validation
 * rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a trigger with two title attributes, which a DOM parser would
   * silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single title attribute.
   */
  test("[TT-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<button class="usa-button usa-tooltip" type="button" title="Top" title="">Show on top</button>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("button").getAttributeNames(),
    ).toEqual(["class", "type", "title"]);
    dom.window.close();
  });

  test("[TT-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<span class="usa-tooltip__body" id="tooltip-1">Top</span><span class="usa-tooltip__body" id="tooltip-1">Bottom</span>',
      "no-dup-id",
    );
  });

  test("[TT-M01] A list nested in a paragraph fails validation", async () => {
    await expectRuleViolation(
      "<p>In this scenario:<ul><li>Top</li></ul></p>",
      "no-implicit-close",
    );
  });

  test("[TT-M01-template] A link closed with a button end tag fails validation", async () => {
    await expectRuleViolation(
      '<a href="#" class="usa-tooltip" title="Bottom">Show on bottom</button>',
      "close-order",
    );
  });
});
