import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-step-indicator/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });
});

describe("center-counters-sm variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("center-counters-sm"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "center-counters-sm");
  });
});

describe("center-counters variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("center-counters"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "center-counters");
  });
});

describe("center-no-labels variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("center-no-labels"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "center-no-labels");
  });
});

describe("center variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("center"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "center");
  });
});

describe("counters-sm variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("counters-sm"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "counters-sm");
  });
});

describe("counters variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("counters"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "counters");
  });
});

describe("no-labels variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("no-labels"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "no-labels");
  });
});

describe("short variant", () => {
  test("[SI-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("short"));
  });

  test("[SI-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "short");
  });
});

describe("consumer multi-step form example", () => {
  test("[SI-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "multi-step-form");
  });
});

/**
 * Negative controls break one markup rule each and prove validation rejects
 * it.
 * Scenario: a step indicator snippet with one broken thing.
 * Expected: validation reports the html-validate rule for that break.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: a segment with two class attributes, which a DOM parser
   * silently reduces to one.
   * Expected: validation of the raw string reports no-dup-attr, and JSDOM
   * keeps only the first attribute, so only raw validation can catch it.
   */
  test("[SI-M01-template] A duplicate attribute in raw markup fails validation", async () => {
    const raw =
      '<li class="usa-step-indicator__segment" class="usa-step-indicator__segment--current" aria-current="true">Step</li>';
    await expectRuleViolation(raw, "no-dup-attr");
    const dom = new JSDOM(`<ol>${raw}</ol>`);
    expect(dom.window.document.querySelector("li").getAttributeNames()).toEqual(
      ["class", "aria-current"],
    );
    dom.window.close();
  });

  test("[SI-M01] A segment list with a non-item child fails validation", async () => {
    await expectRuleViolation(
      '<ol class="usa-step-indicator__segments"><li class="usa-step-indicator__segment">First</li><div class="usa-step-indicator__segment">Second</div></ol>',
      "element-permitted-content",
    );
  });

  test("[SI-M01] An implicitly closed segment fails validation", async () => {
    await expectRuleViolation(
      '<ol class="usa-step-indicator__segments"><li class="usa-step-indicator__segment">First<li class="usa-step-indicator__segment">Second</li></ol>',
      "no-implicit-close",
    );
  });

  test("[SI-M01-consumer] A repeated status region ID fails validation", async () => {
    await expectRuleViolation(
      '<form id="step-form" action="#"><p id="step-status" role="status"></p><p id="step-status" role="status"></p></form>',
      "no-dup-id",
    );
  });
});
