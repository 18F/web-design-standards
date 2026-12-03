import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-radio/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("tile variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("tile"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "tile");
  });
});

describe("disabled variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("disabled tile variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled-tile"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled-tile");
  });
});

describe("aria-disabled variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled");
  });
});

describe("aria-disabled tile variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("aria-disabled-tile"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "aria-disabled-tile");
  });
});

describe("unselected variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("unselected"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "unselected");
  });
});

describe("unselected tile variant", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("unselected-tile"));
  });

  test("[RB-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "unselected-tile");
  });
});

describe("consumer hint example", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("hint"));
  });

  test("[RB-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "hint");
  });
});

describe("consumer validation example", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("validation"));
  });

  test("[RB-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "validation");
  });
});

describe("consumer asynchronous status example", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("status"));
  });

  test("[RB-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "status");
  });
});

describe("consumer purchase example", () => {
  test("[RB-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("transaction"));
  });

  test("[RB-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "transaction");
  });
});

describe("default and tile examples on one page", () => {
  test("[RB-M01-template] Two template groups have valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("pair"));
  });

  test("[RB-M01-consumer] Two composed groups have valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "pair");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: an input with two id attributes, validated as raw text and then
   * parsed by JSDOM.
   * Expected: the validator reports no-dup-attr, while JSDOM keeps only one
   * id, so the check must run before parsing.
   */
  test(
    "[RB-M01-template] An input with duplicate attributes fails validation",
    { tags: ["control"] },
    async () => {
      const raw = '<input type="radio" id="one" id="two">';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("input").getAttributeNames(),
      ).toEqual(["type", "id"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: an input with two id attributes, validated as rendered markup.
   * Expected: the validator reports no-dup-attr.
   */
  test(
    "[RB-M01] A duplicate attribute fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<input type="radio" id="one" id="two">',
        "no-dup-attr",
      );
    },
  );

  /**
   * Scenario: two radios share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[RB-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<input type="radio" id="one"><input type="radio" id="one">',
        "no-dup-id",
      );
    },
  );

  /**
   * The template hardcodes its IDs and group name, so unique IDs for repeated
   * groups are the consumer's job.
   * Scenario: the original default Twig markup concatenated with itself.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[RB-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );

  /**
   * Scenario: a label wraps a div.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[RB-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<label><div>Option</div></label>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a fieldset is left open after its legend.
   * Expected: the validator reports close-order.
   */
  test(
    "[RB-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<fieldset><legend>Choices</legend>",
        "close-order",
      );
    },
  );
});
