import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  rawMarkupFor,
  startFixtureServer,
} from "#components/usa-date-picker/fixture.mjs";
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
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("default");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("default-date variant", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("default-date");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default-date");
  });
});

describe("range-date variant", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("range-date");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "range-date");
  });
});

describe("restricted-date variant", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("restricted-date");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "restricted-date");
  });
});

describe("disabled variant", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("disabled");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("aria-disabled");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("leap-boundary configuration", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("leap-boundary");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "leap-boundary");
  });
});

describe("year-boundary configuration", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("year-boundary");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "year-boundary");
  });
});

describe("month-end configuration", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("month-end");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "month-end");
  });
});

describe("leap-day configuration", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("leap-day");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "leap-day");
  });
});

describe("year-window-bounds configuration", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("year-window-bounds");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "year-window-bounds");
  });
});

describe("disabled-preset configuration", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("disabled-preset");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled-preset");
  });
});

describe("aria-disabled-preset configuration", () => {
  test("[DP-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidTemplate("aria-disabled-preset");
  });

  test("[DP-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled-preset");
  });
});

describe("default variant in the consumer form example", () => {
  test("[DP-M01] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", { query: { form: 1 } });
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: a date input with two id attributes, validated as raw text and
   * then parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM drops the second
   * id and its output validates, so the check must run before parsing.
   */
  test(
    "[DP-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<input id="appointment-date" id="discarded" type="text">';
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
   * Scenario: the field and its hint share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[DP-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<input id="appointment-date"><div id="appointment-date">mm/dd/yyyy</div>',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[DP-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Appointment date</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the form group div is left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[DP-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-form-group"><label for="date">Date</label><input id="date">',
        "close-order",
      );
    },
  );
});
