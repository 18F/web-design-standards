import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-tag/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[TG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[TG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });

  /**
   * Scenario: the story's title with more words, passed through the
   * template's title parameter.
   * Expected: the served page validates with the long text in the tag.
   */
  test("[TG-M01] The rendered response with a long tag has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { long: "1" },
      label: "default long",
    });
  });
});

describe("big variant", () => {
  test("[TG-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("big"));
  });

  test("[TG-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "big");
  });

  test("[TG-M01] The rendered response with a long tag has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "big", {
      query: { long: "1" },
      label: "big long",
    });
  });
});

/**
 * Negative controls break one tag rule each and prove validation rejects it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a tag with two class attributes, which a DOM parser would
   * silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single class attribute.
   */
  test("[TG-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw = '<span class="usa-tag" class="usa-tag--big">Big</span>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    try {
      expect(
        dom.window.document.querySelector("span").getAttributeNames(),
      ).toEqual(["class"]);
    } finally {
      dom.window.close();
    }
  });

  /**
   * Scenario: a block element inside the tag's span, which allows only
   * phrasing content.
   * Expected: validation reports `element-permitted-content`.
   */
  test("[TG-M01] A block inside the tag fails validation", async () => {
    await expectRuleViolation(
      '<span class="usa-tag"><div>Info</div></span>',
      "element-permitted-content",
    );
  });

  /**
   * Scenario: a tag whose paragraph closes before the tag does.
   * Expected: validation reports `close-order`.
   */
  test("[TG-M01] A tag closed after its parent fails validation", async () => {
    await expectRuleViolation(
      '<p><span class="usa-tag">Info</p></span>',
      "close-order",
    );
  });

  /**
   * Scenario: two tags that share one ID.
   * Expected: validation reports `no-dup-id`.
   */
  test("[TG-M01] A second tag with the same ID fails validation", async () => {
    await expectRuleViolation(
      '<span id="status" class="usa-tag">Info</span><span id="status" class="usa-tag">Big</span>',
      "no-dup-id",
    );
  });
});
