import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-alert/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

// Each story is checked twice: the original Twig string before any DOM parser
// can repair it, then the HTTP response the browser tests load.
describe("default variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("emergency variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("emergency"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "emergency");
  });
});

describe("error variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("error"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "error");
  });
});

describe("info variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("info"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "info");
  });
});

describe("no-header variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("no-header"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "no-header");
  });
});

describe("no-icon variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("no-icon"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "no-icon");
  });
});

describe("slim variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("slim"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "slim");
  });
});

describe("success variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("success"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "success");
  });
});

describe("warning variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("warning"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "warning");
  });
});

describe("test variant", () => {
  test("[AL-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("test"));
  });

  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "test");
  });
});

describe("consumer form example", () => {
  test("[AL-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "form");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: an alert snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: an alert with two class attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[AL-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<div class="usa-alert" class="usa-alert--error" role="alert"><div class="usa-alert__body"><p class="usa-alert__text">Text</p></div></div>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(raw);
    expect(
      dom.window.document.querySelector(".usa-alert").getAttributeNames(),
    ).toEqual(["class", "role"]);
    dom.window.close();
  });

  test("[AL-M01] A heading inside the alert paragraph fails validation", async () => {
    await expectRuleViolation(
      '<div class="usa-alert usa-alert--error" role="alert"><div class="usa-alert__body"><p class="usa-alert__text"><h4 class="usa-alert__heading">Error status</h4>Text</p></div></div>',
      "no-implicit-close",
    );
  });

  test("[AL-M01] A list item outside a list fails validation", async () => {
    await expectRuleViolation(
      '<div class="usa-alert"><div class="usa-alert__body"><p class="usa-alert__text">Text</p><li>Item</li></div></div>',
      "element-permitted-parent",
    );
  });
});
