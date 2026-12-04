import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  rawMarkupFor,
  startFixtureServer,
} from "#components/usa-time-picker/fixture.mjs";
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
  test("[TP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("default");
  });

  test("[TP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("default value variant", () => {
  test("[TP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("default-value");
  });

  test("[TP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default-value");
  });
});

describe("disabled variant", () => {
  test("[TP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("disabled");
  });

  test("[TP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[TP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("aria-disabled");
  });

  test("[TP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("limits configuration", () => {
  test("[TP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("limits");
  });

  test("[TP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "limits");
  });
});

describe("consumer validation example", () => {
  test("[TP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("validation");
  });

  test("[TP-M01] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "validation");
  });
});

describe("consumer booking example", () => {
  test("[TP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("booking");
  });

  test("[TP-M01] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "booking");
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: a time input with two id attributes, validated as raw text and
   * then parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM drops the second
   * id and its output validates, so the check must run before parsing.
   */
  test(
    "[TP-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<input id="appointment-time" id="discarded" type="text">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      const parsed = dom.window.document.body.innerHTML;
      dom.window.close();
      expect(parsed).not.toContain('id="discarded"');
      expect((await validator.validateString(parsed)).valid).toBe(true);
    },
  );

  /**
   * Scenario: a hint and an input share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[TP-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div id="appointment-time">Hint</div><input id="appointment-time">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[TP-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Appointment time</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a fieldset with its legend is left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[TP-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<fieldset><legend>Appointment time</legend>",
        "close-order",
      );
    },
  );
});
