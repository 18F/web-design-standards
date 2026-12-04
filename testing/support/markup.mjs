import { expect } from "vitest";
import { HtmlValidate } from "html-validate";
import { fixtureUrl } from "./isolation.mjs";

// Parsing contract for the raw Twig output and the served pages.
// no-implicit-close is a stricter project convention: valid HTML may omit some
// end tags, and WCAG 4.1.1 permits that. The other rules test the parsing
// contract. `extraRules` adds suite-specific rules to the contract, and
// `elements` adds html-validate element metadata for markup that html5 alone
// does not model.
export function createMarkupChecks(extraRules = {}, { elements = [] } = {}) {
  const validator = new HtmlValidate({
    elements: ["html5", ...elements],
    rules: {
      "close-order": "error",
      "element-permitted-content": "error",
      "element-permitted-parent": "error",
      "element-required-content": "error",
      "no-dup-attr": "error",
      "no-dup-id": "error",
      "no-implicit-close": "error",
      ...extraRules,
    },
  });

  // `label` names the markup in failure messages.
  async function expectValidMarkup(html, label) {
    const result = await validator.validateString(html);
    expect(
      result.results.flatMap((item) => item.messages),
      label,
    ).toEqual([]);
    expect(result.valid, label).toBe(true);
  }

  // Fetches `url` and expects a successful response with valid markup.
  async function expectValidMarkupAt(url, label) {
    const response = await fetch(url);
    expect(response.status, label).toBe(200);
    await expectValidMarkup(await response.text(), label);
  }

  // Fetches the fixture page for `variant` from the fixture server at
  // `origin` and expects a successful response with valid markup. `query` adds
  // page options such as `{ layout: "card" }`, and `label` names the page in
  // failure messages.
  async function expectValidResponse(
    origin,
    variant,
    { query = {}, label = variant } = {},
  ) {
    await expectValidMarkupAt(fixtureUrl(origin, { variant, ...query }), label);
  }

  async function expectRuleViolation(html, ruleId) {
    const result = await validator.validateString(html);
    expect(result.valid).toBe(false);
    expect(
      result.results.flatMap((item) =>
        item.messages.map((message) => message.ruleId),
      ),
    ).toContain(ruleId);
  }

  return {
    validator,
    expectValidMarkup,
    expectValidMarkupAt,
    expectValidResponse,
    expectRuleViolation,
  };
}

export const {
  validator,
  expectValidMarkup,
  expectValidMarkupAt,
  expectValidResponse,
  expectRuleViolation,
} = createMarkupChecks();
