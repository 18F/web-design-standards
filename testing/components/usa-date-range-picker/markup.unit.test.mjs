import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  rawMarkupFor,
  startFixtureServer,
} from "#components/usa-date-range-picker/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
  validator,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

const expectValidTemplate = async (name) =>
  expectValidMarkup(await rawMarkupFor(name), name);

describe("default variant", () => {
  test("[DR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("default");
  });

  test("[DR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("default-date variant", () => {
  test("[DR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("default-date");
  });

  test("[DR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default-date");
  });
});

describe("restricted-date variant", () => {
  test("[DR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("restricted-date");
  });

  test("[DR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "restricted-date");
  });
});

describe("disabled variant", () => {
  test("[DR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("disabled");
  });

  test("[DR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[DR-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("aria-disabled");
  });

  test("[DR-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("default variant in the consumer form example", () => {
  test("[DR-M01] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", { query: { form: 1 } });
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: a start date input with two id attributes, validated as raw
   * text and then parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM drops the second
   * id and its output validates, so the check must run before parsing.
   */
  test(
    "[DR-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<input id="event-date-start" id="discarded" type="text">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      const parsed = dom.window.document.body.innerHTML;
      dom.window.close();
      expect(parsed, "Parsed markup").not.toContain('id="discarded"');
      expect(
        (await validator.validateString(parsed)).valid,
        "Parsed markup must validate",
      ).toBe(true);
    },
  );

  /**
   * Scenario: the start and end fields share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[DR-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<input id="event-date-start"><input id="event-date-start">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[DR-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Event start date</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the start form group div is left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[DR-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-form-group"><label for="event-date-start">Event start date</label><input id="event-date-start">',
        "close-order",
      );
    },
  );
});
