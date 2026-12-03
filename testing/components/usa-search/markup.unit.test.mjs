import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-search/fixture.mjs";
import { createMarkupChecks } from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

/**
 * Validate original Twig output and the HTTP response as separately scoped
 * checks. no-missing-references also catches a label whose for attribute
 * names no field.
 */
const { expectRuleViolation, expectValidMarkup, expectValidResponse } =
  createMarkupChecks({ "no-missing-references": "error" });

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[SR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[SR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("big variant", () => {
  test("[SR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("big"));
  });

  test("[SR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "big");
  });
});

describe("small variant", () => {
  test("[SR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("small"));
  });

  test("[SR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "small");
  });
});

describe("lang-es variant", () => {
  test("[SR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("lang-es"));
  });

  test("[SR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "lang-es");
  });
});

describe("big-lang-es variant", () => {
  test("[SR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("big-lang-es"));
  });

  test("[SR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "big-lang-es");
  });
});

describe("small-lang-es variant", () => {
  test("[SR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("small-lang-es"));
  });

  test("[SR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "small-lang-es");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: a field with two name attributes, validated as raw text and
   * then parsed by JSDOM.
   * Expected: validation rejects the duplicate attribute, which JSDOM would
   * silently drop.
   */
  test(
    "[SR-M01-template] A duplicate attribute that parsing would drop fails validation",
    { tags: ["control"] },
    async () => {
      const raw =
        '<label for="search-field">Search</label><input id="search-field" type="search" name="search" name="query">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("input").getAttributeNames(),
        "Parsed field attributes",
      ).toEqual(["id", "type", "name"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: the default story rendered twice on one page.
   * Expected: validation rejects the repeated field ID.
   */
  test(
    "[SR-M01] A search rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );

  /**
   * Scenario: the default story with its field's ID changed, so the label's
   * for attribute names no element.
   * Expected: validation rejects the missing reference.
   */
  test(
    "[SR-M01] A label whose for names nothing fails validation",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("default")).replace(
        'id="search-field"',
        'id="other-field"',
      );
      await expectRuleViolation(markup, "no-missing-references");
    },
  );
});
