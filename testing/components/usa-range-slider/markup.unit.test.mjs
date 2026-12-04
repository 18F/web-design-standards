import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-range-slider/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[RS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[RS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("disabled variant", () => {
  test("[RS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[RS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[RS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled"));
  });

  test("[RS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("unit configuration", () => {
  test("[RS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("unit"));
  });

  test("[RS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "unit");
  });
});

describe("preposition configuration", () => {
  test("[RS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("preposition"));
  });

  test("[RS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "preposition");
  });
});

describe("consumer review example", () => {
  test("[RS-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "review");
  });
});

describe("consumer sticky header example", () => {
  test("[RS-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "sticky" },
    });
  });
});

describe("consumer card example", () => {
  test("[RS-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "card" },
    });
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: a range input with two id attributes, validated as raw text
   * and then parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM keeps only one
   * id, so the check must run before parsing.
   */
  test(
    "[RS-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<input class="usa-range" type="range" id="one" id="two">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("input").getAttributeNames(),
      ).toEqual(["class", "type", "id"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: the hint and the slider share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[RS-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<span class="usa-hint" id="one">Hint</span><input class="usa-range" type="range" id="one">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[RS-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Label</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the form and the hint are left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[RS-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<form class="usa-form"><span class="usa-hint">',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the unchanged default example is rendered twice on one page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[RS-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});
