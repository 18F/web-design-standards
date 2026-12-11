import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-memorable-date/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[MM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[MM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("disabled variant", () => {
  test("[MM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[MM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[MM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled"));
  });

  test("[MM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("consumer sticky header example", () => {
  test("[MM-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "sticky" },
    });
  });
});

describe("consumer card example", () => {
  test("[MM-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "card" },
    });
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: an input with two id attributes, validated as raw text and then
   * parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM keeps only one
   * id, so the check must run before parsing.
   */
  test(
    "[MM-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<input class="usa-input" id="one" id="two">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("input").getAttributeNames(),
      ).toEqual(["class", "id"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: a field and its hint share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[MM-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<span class="usa-hint" id="one"></span><input class="usa-input" id="one">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a legend wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[MM-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<fieldset><legend><div>Legend</div></legend></fieldset>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the fieldset and the form group are left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[MM-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<fieldset class="usa-fieldset"><div class="usa-form-group">',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the unchanged default example is rendered twice on one page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[MM-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});
