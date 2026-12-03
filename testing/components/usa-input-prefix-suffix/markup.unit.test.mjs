import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-input-prefix-suffix/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("prefix variant", () => {
  test("[PS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("prefix"));
  });

  test("[PS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "prefix");
  });
});

describe("disabled prefix variant", () => {
  test("[PS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("prefix-disabled"));
  });

  test("[PS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "prefix-disabled");
  });
});

describe("aria-disabled prefix variant", () => {
  test("[PS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("prefix-aria-disabled"));
  });

  test("[PS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "prefix-aria-disabled");
  });
});

describe("suffix variant", () => {
  test("[PS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("suffix"));
  });

  test("[PS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "suffix");
  });
});

describe("disabled suffix variant", () => {
  test("[PS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("suffix-disabled"));
  });

  test("[PS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "suffix-disabled");
  });
});

describe("aria-disabled suffix variant", () => {
  test("[PS-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("suffix-aria-disabled"));
  });

  test("[PS-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "suffix-aria-disabled");
  });
});

describe("consumer checkout example", () => {
  test("[PS-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "checkout");
  });
});

describe("consumer sticky header example", () => {
  test("[PS-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "prefix", {
      query: { layout: "sticky" },
    });
  });
});

describe("consumer card example", () => {
  test("[PS-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "suffix", {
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
    "[PS-M01-template] An input with duplicate attributes fails validation",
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
   * Scenario: two inputs in one group share an id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[PS-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-input-group"><input class="usa-input" id="one"><input class="usa-input" id="one"></div>',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps the input group's div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[PS-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<label><div class="usa-input-group"></div></label>',
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the form and the input group are left open.
   * Expected: the validator reports close-order.
   */
  test(
    "[PS-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<form class="usa-form"><div class="usa-input-group">',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the unchanged suffix example is rendered twice on one page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[PS-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("suffix");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});
