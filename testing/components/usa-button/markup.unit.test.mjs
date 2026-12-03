import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-button/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("secondary variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("secondary"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "secondary");
  });
});

describe("accent-cool variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("accent-cool"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "accent-cool");
  });
});

describe("accent-warm variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("accent-warm"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "accent-warm");
  });
});

describe("base variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("base"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "base");
  });
});

describe("outline variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("outline"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "outline");
  });
});

describe("outline-inverse variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("outline-inverse"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "outline-inverse");
  });
});

describe("big variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("big"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "big");
  });
});

describe("unstyled variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("unstyled"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "unstyled");
  });
});

describe("icon variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("icon"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "icon");
  });
});

describe("links variant", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("links"));
  });

  test("[BT-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "links");
  });
});

describe("consumer links outline-inverse example", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("links-outline-inverse"));
  });

  test("[BT-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "links-outline-inverse");
  });
});

describe("consumer form example", () => {
  test("[BT-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("form"));
  });

  test("[BT-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "form");
  });
});

/**
 * Negative controls break one button rule each and prove validation rejects
 * it.
 * Scenario: a markup snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a button with two type attributes, which a DOM parser would
   * silently reduce to one.
   * Expected: validation of the raw markup reports `no-dup-attr`, and JSDOM
   * keeps a single type attribute.
   */
  test("[BT-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<button class="usa-button" type="button" type="submit">Go</button>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector("button").getAttributeNames(),
    ).toEqual(["class", "type"]);
    dom.window.close();
  });

  test("[BT-M01] A duplicate ID fails validation", async () => {
    await expectRuleViolation(
      '<button type="button" id="go">Go</button><button type="button" id="go">Stop</button>',
      "no-dup-id",
    );
  });

  test("[BT-M01] A button nested in a link fails validation", async () => {
    await expectRuleViolation(
      '<a class="usa-button" href="#"><button type="button">Go</button></a>',
      "element-permitted-content",
    );
  });

  test("[BT-M01-consumer] A missing closing tag fails validation", async () => {
    await expectRuleViolation(
      '<form action="/submitted"><button type="submit">Go</button><span>',
      "close-order",
    );
  });
});
