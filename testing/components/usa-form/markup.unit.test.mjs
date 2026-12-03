import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-form/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { fixtureUrl } from "#support/isolation.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * `markup` with the reset password title legend and the rest of its form
 * wrapped in a fieldset.
 */
const groupLegend = (markup) =>
  markup.replace(
    /(<legend class="usa-legend usa-legend--large">Reset password<\/legend>)([\s\S]*)(<\/form>)/,
    '<fieldset class="usa-fieldset">$1$2</fieldset>$3',
  );

/** `markup` with the placeholder value proposition description escaped. */
const escapeDescription = (markup) =>
  markup.replace(/<p><(Here’s[^>]*)><\/p>/, "<p>&lt;$1&gt;</p>");

/** The page the fixture server serves for `variant`. */
async function servedPage(variant) {
  const response = await fetch(fixtureUrl(server.url, { variant }));
  expect(response.status, `Status of the ${variant} response`).toBe(200);
  return response.text();
}

describe("mailing address variant", () => {
  test("[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("mailing-address"));
  });

  test("[FM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "mailing-address");
  });
});

describe("name variant", () => {
  test("[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("name"));
  });

  test("[FM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "name");
  });
});

describe("reset password variant", () => {
  /**
   * The title legend sits directly in the form, where a legend is not
   * permitted.
   * Scenario: validate the reset password story's Twig output as raw text.
   * Expected: no rule fails.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-password-reset-form.twig
   */
  test(
    "[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing",
    { tags: ["FM-RESET-LEGEND-UNGROUPED"] },
    async () => {
      await expectValidMarkup(
        await rawMarkupFor("reset-password"),
        "A legend directly in a form names no group",
      );
    },
  );

  /**
   * The served page carries the same title legend outside any fieldset.
   * Scenario: fetch the reset password page and validate it.
   * Expected: no rule fails.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-password-reset-form.twig
   */
  test(
    "[FM-M01] The rendered response has valid structure and unique IDs",
    { tags: ["FM-RESET-LEGEND-UNGROUPED"] },
    async () => {
      await expectValidResponse(server.url, "reset-password", {
        label: "A legend directly in a form names no group",
      });
    },
  );
});

describe("sign in variant", () => {
  test("[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("sign-in"));
  });

  test("[FM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sign-in");
  });
});

describe("spanish sign in variant", () => {
  test("[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("sign-in-spanish"));
  });

  test("[FM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "sign-in-spanish");
  });
});

describe("multiple sign in variant", () => {
  /**
   * The unescaped placeholder description opens a <Here’s> element that
   * never closes.
   * Scenario: validate the multiple sign-in story's Twig output as raw text.
   * Expected: no rule fails.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_value-props.twig
   */
  test(
    "[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing",
    { tags: ["FM-VALUE-PROPS-UNESCAPED"] },
    async () => {
      await expectValidMarkup(
        await rawMarkupFor("sign-in-multiple"),
        "The value proposition description must print as text",
      );
    },
  );

  /**
   * The served page carries the same unclosed element.
   * Scenario: fetch the multiple sign-in page and validate it.
   * Expected: no rule fails.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_value-props.twig
   */
  test(
    "[FM-M01] The rendered response has valid structure and unique IDs",
    { tags: ["FM-VALUE-PROPS-UNESCAPED"] },
    async () => {
      await expectValidResponse(server.url, "sign-in-multiple", {
        label: "The value proposition description must print as text",
      });
    },
  );
});

describe("spanish multiple sign in variant", () => {
  /**
   * The Spanish story shares the unescaped placeholder description.
   * Scenario: validate the Spanish multiple sign-in story's Twig output as
   * raw text.
   * Expected: no rule fails.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_value-props.twig
   */
  test(
    "[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing",
    { tags: ["FM-VALUE-PROPS-UNESCAPED"] },
    async () => {
      await expectValidMarkup(
        await rawMarkupFor("sign-in-multiple-spanish"),
        "The value proposition description must print as text",
      );
    },
  );

  /**
   * The served page carries the same unclosed element.
   * Scenario: fetch the Spanish multiple sign-in page and validate it.
   * Expected: no rule fails.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/templates/usa-sign-in/includes/_value-props.twig
   */
  test(
    "[FM-M01] The rendered response has valid structure and unique IDs",
    { tags: ["FM-VALUE-PROPS-UNESCAPED"] },
    async () => {
      await expectValidResponse(server.url, "sign-in-multiple-spanish", {
        label: "The value proposition description must print as text",
      });
    },
  );
});

describe("disabled variant", () => {
  test("[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("disabled"));
  });

  test("[FM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "disabled");
  });
});

describe("error variant", () => {
  test("[FM-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("error"));
  });

  test("[FM-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "error");
  });
});

describe("consumer validation example", () => {
  test("[FM-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "validation");
  });
});

describe("consumer review example", () => {
  test("[FM-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "review");
  });
});

describe("consumer sticky header example", () => {
  test("[FM-M01-consumer] The composed page has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "mailing-address", {
      query: { layout: "sticky" },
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
    "[FM-M01-template] An input with duplicate attributes fails validation",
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
   * Scenario: a field and its hint share one id.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[FM-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<span class="usa-hint" id="one"></span><input class="usa-input" id="one">',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a legend placed directly in a form, outside any fieldset.
   * Expected: the validator reports element-permitted-content.
   */
  test(
    "[FM-M01] A legend outside a fieldset fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<form class="usa-form"><legend class="usa-legend">Title</legend></form>',
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a paragraph holding unescaped placeholder text in angle
   * brackets.
   * Expected: the validator reports close-order.
   */
  test(
    "[FM-M01] Unescaped angle-bracket text fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation("<p><Here’s space></p>", "close-order");
    },
  );

  /**
   * Scenario: the unchanged mailing address story is rendered twice on one
   * page.
   * Expected: the validator reports no-dup-id.
   */
  test(
    "[FM-M01-consumer] An example rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("mailing-address");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: the reset password story's Twig output with its title legend
   * and the rest of the form wrapped in a fieldset.
   * Expected: the validator accepts it, so the shipped failure comes from
   * the legend's place, not from the rest of the form.
   */
  test(
    "[FM-M01-template] The reset password form with its legend in a fieldset passes the markup check",
    { tags: ["control"] },
    async () => {
      const markup = groupLegend(await rawMarkupFor("reset-password"));
      expect(markup).toContain(
        '<form class="usa-form">\n  <fieldset class="usa-fieldset"><legend',
      );
      await expectValidMarkup(markup);
    },
  );

  /**
   * Scenario: the multiple sign-in story's Twig output with the placeholder
   * description's angle brackets escaped.
   * Expected: the validator accepts it, so the shipped failure comes from
   * the unescaped description alone.
   */
  test(
    "[FM-M01-template] The multiple sign-in page with an escaped description passes the markup check",
    { tags: ["control"] },
    async () => {
      const markup = escapeDescription(await rawMarkupFor("sign-in-multiple"));
      expect(markup).toContain("<p>&lt;Here’s space");
      await expectValidMarkup(markup);
    },
  );

  /**
   * Scenario: the served reset password page with its title legend and the
   * rest of the form wrapped in a fieldset.
   * Expected: the validator accepts the whole page, so the served page's
   * failure comes from the legend's place, not from the shell.
   */
  test(
    "[FM-M01] The served reset password page with its legend in a fieldset passes the markup check",
    { tags: ["control"] },
    async () => {
      const markup = groupLegend(await servedPage("reset-password"));
      expect(markup).toContain('<fieldset class="usa-fieldset"><legend');
      await expectValidMarkup(markup);
    },
  );

  /**
   * Scenario: the served multiple sign-in page with the placeholder
   * description's angle brackets escaped.
   * Expected: the validator accepts the whole page, so the served page's
   * failure comes from the unescaped description alone.
   */
  test(
    "[FM-M01] The served multiple sign-in page with an escaped description passes the markup check",
    { tags: ["control"] },
    async () => {
      const markup = escapeDescription(await servedPage("sign-in-multiple"));
      expect(markup).toContain("<p>&lt;Here’s space");
      await expectValidMarkup(markup);
    },
  );
});
