import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-file-input/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("error variant", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("error"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "error");
  });
});

describe("multiple variant", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("multiple"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "multiple");
  });
});

describe("specific variant", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("specific"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "specific");
  });
});

describe("wildcard variant", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("wildcard"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "wildcard");
  });
});

describe("disabled variant", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("aria-disabled variant", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("test pattern", () => {
  test("[FI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("test"));
  });

  test("[FI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "test");
  });
});

describe("consumer review example", () => {
  test("[FI-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "review");
  });
});

describe("consumer sticky header example", () => {
  test("[FI-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "sticky" },
    });
  });
});

describe("consumer card example", () => {
  test("[FI-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default", {
      query: { layout: "card" },
    });
  });
});

describe("negative controls", () => {
  /**
   * Negative controls feed the validator broken markup and prove the named
   * rule rejects it.
   * Scenario: a file input with two id attributes, validated as raw text and
   * then parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM keeps only one
   * id, so the check must run before parsing.
   */
  test(
    "[FI-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw =
        '<input class="usa-file-input" type="file" id="one" id="two">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("input").getAttributeNames(),
      ).toEqual(["class", "type", "id"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: two file inputs share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[FI-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<input type="file" id="one"><input type="file" id="one">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[FI-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Label</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: the form group is left open around its label.
   * Expected: the validator reports close-order.
   */
  test(
    "[FI-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-form-group"><label for="one">Label</label>',
        "close-order",
      );
    },
  );

  /**
   * Scenario: the unchanged default example is rendered twice on one page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[FI-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});
