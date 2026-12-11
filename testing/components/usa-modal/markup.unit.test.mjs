import { describe, test } from "vitest";
import {
  integrations,
  rawMarkupFor,
  startFixtureServer,
} from "#components/usa-modal/fixture.mjs";
import {
  expectRuleViolation,
  expectValidMarkup,
  expectValidResponse,
} from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

const server = useFixtureServer(startFixtureServer);

describe("default variant", () => {
  test("[MD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[MD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });

  /**
   * Scenario: validate the page of every consumer example: two openers, a
   * removed opener, background state, a focused heading, long and sticky
   * content, a delete request and a contact form.
   * Expected: each page is valid before the browser repairs anything.
   */
  test("[MD-M01] Every consumer example page has valid structure and unique IDs", async () => {
    for (const integration of integrations)
      await expectValidResponse(server.url, integration);
  });
});

describe("large variant", () => {
  test("[MD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("large"));
  });

  test("[MD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "large");
  });
});

describe("forced-action variant", () => {
  test("[MD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("forced-action"));
  });

  test("[MD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "forced-action");
  });
});

describe("nested-form variant", () => {
  test("[MD-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("nested-form"));
  });

  test("[MD-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "nested-form");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: a close button with two data-close-modal attributes.
   * Expected: validation rejects the duplicate attribute.
   */
  test(
    "[MD-M01] A duplicate attribute fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<button type="button" data-close-modal data-close-modal>Go back</button>',
        "no-dup-attr",
      );
    },
  );

  /**
   * Scenario: two headings with the ID "modal-1-heading".
   * Expected: validation rejects the duplicate ID.
   */
  test(
    "[MD-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<h2 id="modal-1-heading">One</h2><h2 id="modal-1-heading">Two</h2>',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a button directly inside the footer's list.
   * Expected: validation rejects the invalid nesting.
   */
  test(
    "[MD-M01] Invalid nesting fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<ul class="usa-button-group"><button type="button">Go back</button></ul>',
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a paragraph inside the dialog with no closing tag.
   * Expected: validation rejects the implicitly closed paragraph.
   */
  test(
    "[MD-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-modal"><p>You have unsaved changes.</div>',
        "no-implicit-close",
      );
    },
  );
});
