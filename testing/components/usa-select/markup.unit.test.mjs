import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-select/fixture.mjs";
import { createMarkupChecks } from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

/**
 * Validate original Twig output and the HTTP response as separately scoped
 * checks. attribute-allowed-values also catches a size or multiple value the
 * select does not accept. It takes the multiple story's size="0", which the
 * html-validate metadata allows and browsers treat as no size at all.
 */
const { expectRuleViolation, expectValidMarkup, expectValidResponse } =
  createMarkupChecks({ "attribute-allowed-values": "error" });

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[SL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[SL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("disabled variant", () => {
  test("[SL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[SL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[SL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled"));
  });

  test("[SL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("multiple variant", () => {
  test("[SL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("multiple"));
  });

  test("[SL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "multiple");
  });
});

describe("consumer review example", () => {
  test("[SL-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "review");
  });
});

describe("consumer sticky header example", () => {
  test("[SL-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "sticky" },
    });
  });
});

describe("consumer card example", () => {
  test("[SL-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "card" },
    });
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: a select with two id attributes, validated as raw text and
   * then parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM keeps only one
   * id, so the check must run before parsing.
   */
  test(
    "[SL-M01-template] A select with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<select class="usa-select" id="one" id="two"></select>';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("select").getAttributeNames(),
      ).toEqual(["class", "id"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: the list that allows several choices gets size="-1".
   * Expected: the validator reports attribute-allowed-values.
   */
  test(
    "[SL-M01-template] A negative list size fails validation",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("multiple")).replace(
        'size="0"',
        'size="-1"',
      );
      expect(markup).toContain('size="-1"');
      await expectRuleViolation(markup, "attribute-allowed-values");
    },
  );

  /**
   * Scenario: the label and the select share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[SL-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<label class="usa-label" id="one" for="one">Label</label><select class="usa-select" id="one"></select>',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a select holds a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[SL-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<select class="usa-select"><div>Option</div></select>',
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the form and the select are left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[SL-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<form class="usa-form"><select class="usa-select">',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the unchanged default example is rendered twice on one page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[SL-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});
