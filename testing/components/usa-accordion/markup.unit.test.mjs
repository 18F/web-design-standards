import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-accordion/fixture.mjs";
import { createMarkupChecks } from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

/**
 * Validate original Twig output and the HTTP response as separately scoped
 * checks. no-missing-references also catches an aria-controls value that names
 * no element.
 */
const { expectRuleViolation, expectValidMarkup, expectValidResponse } =
  createMarkupChecks({ "no-missing-references": "error" });

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: parse the original Twig output and follow each button's
 * aria-controls.
 * Expected: it names exactly one element, that element is the panel directly
 * after the button's heading, and no two buttons share a panel. Returns the
 * problems found.
 */
function panelReferenceProblems(html) {
  const dom = new JSDOM(html);
  try {
    const { document } = dom.window;
    const problems = [];
    const buttons = [...document.querySelectorAll(".usa-accordion__button")];
    if (!buttons.length) problems.push("No accordion buttons");
    const controlled = buttons.map((button) =>
      button.getAttribute("aria-controls"),
    );
    if (new Set(controlled).size !== controlled.length)
      problems.push(`Buttons share a panel: ${controlled.join(", ")}`);
    for (const [index, id] of controlled.entries()) {
      const matches = document.querySelectorAll(`[id="${id}"]`);
      if (matches.length !== 1)
        problems.push(`Button ${index + 1} names ${matches.length} elements`);
      const heading = buttons[index].parentElement;
      if (heading.nextElementSibling !== matches[0])
        problems.push(`Panel ${id} does not follow its heading`);
    }
    return problems;
  } finally {
    dom.window.close();
  }
}

describe("default variant", () => {
  test("[AC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[AC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });

  test("[AC-M02] Each button controls one unique panel that follows its heading", async () => {
    expect(
      panelReferenceProblems(await rawMarkupFor("default")),
      "Panel reference problems",
    ).toEqual([]);
  });
});

describe("bordered variant", () => {
  test("[AC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("bordered"));
  });

  test("[AC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "bordered");
  });

  test("[AC-M02] Each button controls one unique panel that follows its heading", async () => {
    expect(
      panelReferenceProblems(await rawMarkupFor("bordered")),
      "Panel reference problems",
    ).toEqual([]);
  });
});

describe("multiselectable variant", () => {
  test("[AC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("multiselectable"));
  });

  test("[AC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "multiselectable");
  });

  test("[AC-M02] Each button controls one unique panel that follows its heading", async () => {
    expect(
      panelReferenceProblems(await rawMarkupFor("multiselectable")),
      "Panel reference problems",
    ).toEqual([]);
  });
});

describe("icon-start variant", () => {
  test("[AC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("icon-start"));
  });

  test("[AC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "icon-start");
  });

  test("[AC-M02] Each button controls one unique panel that follows its heading", async () => {
    expect(
      panelReferenceProblems(await rawMarkupFor("icon-start")),
      "Panel reference problems",
    ).toEqual([]);
  });
});

describe("icon-end variant", () => {
  test("[AC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("icon-end"));
  });

  test("[AC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "icon-end");
  });

  test("[AC-M02] Each button controls one unique panel that follows its heading", async () => {
    expect(
      panelReferenceProblems(await rawMarkupFor("icon-end")),
      "Panel reference problems",
    ).toEqual([]);
  });
});

describe("consumer panel link example", () => {
  test("[AC-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("linked"));
  });

  test("[AC-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "linked");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: a button with two aria-controls attributes, validated as raw
   * text and then parsed by JSDOM.
   * Expected: validation rejects the duplicate attribute, which JSDOM would
   * silently drop.
   */
  test(
    "[AC-M01-template] A duplicate attribute that parsing would drop fails validation",
    { tags: ["control"] },
    async () => {
      const raw =
        '<button type="button" aria-controls="a1" aria-controls="a2">First</button><div id="a1"></div><div id="a2"></div>';
      await expectRuleViolation(raw, "no-dup-attr");
      const dom = new JSDOM(raw);
      expect(
        dom.window.document.querySelector("button").getAttributeNames(),
        "Parsed button attributes",
      ).toEqual(["type", "aria-controls"]);
      dom.window.close();
    },
  );

  /**
   * Scenario: two elements with the ID "a1".
   * Expected: validation rejects the duplicate ID.
   */
  test(
    "[AC-M01] A duplicate ID fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div id="a1"></div><div id="a1"></div>',
        "no-dup-id",
      );
    },
  );

  /**
   * Scenario: a div inside a heading.
   * Expected: validation rejects the block content.
   */
  test(
    "[AC-M01] A block inside a heading fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<h4><div>First Amendment</div></h4>",
        "element-permitted-content",
      );
    },
  );

  /**
   * Scenario: a button whose aria-controls names a missing ID.
   * Expected: validation rejects the missing reference.
   */
  test(
    "[AC-M01] An aria-controls value that names no element fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<button type="button" aria-controls="missing">First</button>',
        "no-missing-references",
      );
    },
  );

  /**
   * Scenario: an accordion and heading left unclosed.
   * Expected: validation rejects the close order.
   */
  test(
    "[AC-M01] A missing closing tag fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<div class="usa-accordion"><h4 class="usa-accordion__heading">',
        "close-order",
      );
    },
  );

  /**
   * Scenario: a paragraph inserted between the second heading and its panel.
   * Expected: the structure check reports that panel a2 does not follow its
   * heading.
   */
  test(
    "[AC-M02] A panel that does not follow its heading fails the structure check",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("default")).replace(
        '<div id="a2"',
        '<p>Inserted</p><div id="a2"',
      );
      expect(
        panelReferenceProblems(markup),
        "Panel reference problems",
      ).toEqual(["Panel a2 does not follow its heading"]);
    },
  );

  /**
   * Scenario: the second button points at the first panel.
   * Expected: the structure check reports the shared panel.
   */
  test(
    "[AC-M02] A panel shared by two buttons fails the structure check",
    { tags: ["control"] },
    async () => {
      const markup = (await rawMarkupFor("default")).replace(
        'aria-controls="a2"',
        'aria-controls="a1"',
      );
      expect(
        panelReferenceProblems(markup),
        "Panel reference problems",
      ).toContain("Buttons share a panel: a1, a1, a3, a4, a5");
    },
  );
});
