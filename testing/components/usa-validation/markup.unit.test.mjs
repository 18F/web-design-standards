import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-validation/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[VL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[VL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("textarea variant", () => {
  test("[VL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("textarea"));
  });

  test("[VL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "textarea");
  });
});

describe("consumer review example", () => {
  test("[VL-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "review");
  });
});

describe("consumer hint example", () => {
  test("[VL-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "hint");
  });
});

describe("consumer sticky header example", () => {
  test("[VL-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "sticky" },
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
    "[VL-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<input class="usa-input" id="one" id="two">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("input").getAttributeNames(),
        "Attributes JSDOM keeps",
      ).toEqual(["class", "id"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: the requirement list and the field share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[VL-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<ul class="usa-checklist" id="code"></ul><input class="usa-input" id="code">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a requirement list holds a paragraph instead of list items.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[VL-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<ul class="usa-checklist"><p>Use at least one number</p></ul>',
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the fieldset and the alert body are left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[VL-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<form class="usa-form"><fieldset class="usa-fieldset"><div class="usa-alert__body"></form>',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the unchanged default example is rendered twice on one page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[VL-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});
