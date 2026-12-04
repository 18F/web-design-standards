import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  rawMarkupFor,
  startFixtureServer,
} from "#components/usa-combo-box/fixture.mjs";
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
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("default");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("disabled variant", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("disabled");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("aria-disabled");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("multiple variant", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("multiple");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "multiple");
  });
});

describe("preset configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("preset");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "preset");
  });
});

describe("placeholder configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("placeholder");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "placeholder");
  });
});

describe("disabled preset configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("disabled-preset");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled-preset");
  });
});

describe("aria-disabled preset configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("aria-disabled-preset");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled-preset");
  });
});

describe("required configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("required");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "required");
  });
});

describe("custom filter configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("custom-filter");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "custom-filter");
  });
});

describe("no-filtering configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("no-filtering");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "no-filtering");
  });
});

describe("diacritics configuration", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("diacritics");
  });

  test("[CX-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "diacritics");
  });
});

describe("consumer hint example", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("hint");
  });

  test("[CX-M01] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "hint");
  });
});

describe("consumer validation example", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("validation");
  });

  test("[CX-M01] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "validation");
  });
});

describe("consumer transaction example", () => {
  test("[CX-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("transaction");
  });

  test("[CX-M01] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "transaction");
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: a select with two id attributes, validated as raw text and then
   * parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM drops the second
   * id and its output validates, so the check must run before parsing.
   */
  test(
    "[CX-M01-template] A select with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw =
        '<select id="fruit" id="discarded"><option>Apple</option></select>';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      const parsed = dom.window.document.body.innerHTML;
      dom.window.close();
      expect(parsed).not.toContain('id="discarded"');
      expect((await validator.validateString(parsed)).valid).toBe(true);
    },
  );

  /**
   * Scenario: a select and an input share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[CX-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<select id="fruit"></select><input id="fruit">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[CX-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Fruit</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a fieldset with its legend is left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[CX-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<fieldset><legend>Fruit</legend>",
        "close-order",
      );
    },
  );
});
