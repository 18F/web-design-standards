import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-character-count/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[CC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[CC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("disabled variant", () => {
  test("[CC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[CC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[CC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled"));
  });

  test("[CC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("consumer review example", () => {
  test("[CC-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "review");
  });
});

describe("consumer sticky header example", () => {
  test("[CC-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "sticky" },
    });
  });
});

describe("consumer card example", () => {
  test("[CC-M01-consumer] The composed page has valid structure and unique IDs", async () => {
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
    "[CC-M01-template] An input with duplicate attributes fails validation",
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
   * Scenario: an input and a textarea share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[CC-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<input class="usa-input" id="one"><textarea id="one"></textarea>',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[CC-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Label</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the character count wrapper and form group are left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[CC-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-character-count"><div class="usa-form-group">',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the unchanged default example is rendered twice on one page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[CC-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});
