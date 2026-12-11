import { describe, expect, test } from "vitest";
import { JSDOM } from "jsdom";
import {
  startFixtureServer,
  rawMarkupFor,
} from "#components/usa-banner/fixture.mjs";
import { createMarkupChecks } from "#support/markup.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";

/**
 * Validate original Twig output and the HTTP response as separately scoped
 * checks. no-missing-references also catches an aria-controls or
 * aria-labelledby value that names no element.
 */
const { expectRuleViolation, expectValidMarkup, expectValidResponse } =
  createMarkupChecks({ "no-missing-references": "error" });

const server = useFixtureServer(startFixtureServer);

/**
 * Scenario: parse the original Twig output and follow each banner button's
 * aria-controls.
 * Expected: it names exactly one element, the guidance that directly follows
 * the button's header in the same banner, and no two buttons share it.
 * Returns the problems found.
 */
function guidanceReferenceProblems(html) {
  const dom = new JSDOM(html);
  try {
    const { document } = dom.window;
    const problems = [];
    const buttons = [...document.querySelectorAll(".usa-banner__button")];
    if (!buttons.length) problems.push("No banner buttons");
    const controlled = buttons.map((button) =>
      button.getAttribute("aria-controls"),
    );
    if (new Set(controlled).size !== controlled.length)
      problems.push(`Buttons share guidance: ${controlled.join(", ")}`);
    for (const [index, id] of controlled.entries()) {
      const matches = document.querySelectorAll(`[id="${id}"]`);
      if (matches.length !== 1)
        problems.push(`Button ${index + 1} names ${matches.length} elements`);
      else if (
        buttons[index].closest(".usa-banner__header")?.nextElementSibling !==
          matches[0] ||
        !matches[0].matches(".usa-banner__content")
      )
        problems.push(`Guidance ${id} does not directly follow its header`);
    }
    return problems;
  } finally {
    dom.window.close();
  }
}

/**
 * Scenario: parse the original Twig output and follow each lock icon's
 * aria-labelledby, as a browser does: to the first element with that ID.
 * Expected: every reference resolves to a desc inside the same lock.
 * Returns the problems found.
 */
function lockNameProblems(html) {
  const dom = new JSDOM(html);
  try {
    const { document } = dom.window;
    const problems = [];
    const locks = [...document.querySelectorAll(".usa-banner__lock-image")];
    if (!locks.length) problems.push("No lock icons");
    for (const [index, lock] of locks.entries()) {
      const ids = (lock.getAttribute("aria-labelledby") ?? "").split(/\s+/);
      for (const id of ids.filter(Boolean)) {
        const target = document.getElementById(id);
        if (!target) problems.push(`Lock ${index + 1} names no element ${id}`);
        else if (target.closest(".usa-banner__lock-image") !== lock)
          problems.push(`Lock ${index + 1} takes its name from another lock`);
      }
      if (!ids.some(Boolean))
        problems.push(`Lock ${index + 1} has no aria-labelledby`);
    }
    return problems;
  } finally {
    dom.window.close();
  }
}

describe("default variant", () => {
  test("[BN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default"));
  });

  test("[BN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default");
  });

  test("[BN-M02] The button controls the one guidance that directly follows its header", async () => {
    expect(
      guidanceReferenceProblems(await rawMarkupFor("default")),
      "Guidance reference problems",
    ).toEqual([]);
  });

  test("[BN-M03] The lock icon takes its name from its own desc", async () => {
    expect(
      lockNameProblems(await rawMarkupFor("default")),
      "Lock name problems",
    ).toEqual([]);
  });
});

describe("default-spanish variant", () => {
  test("[BN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("default-spanish"));
  });

  test("[BN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "default-spanish");
  });

  test("[BN-M02] The button controls the one guidance that directly follows its header", async () => {
    expect(
      guidanceReferenceProblems(await rawMarkupFor("default-spanish")),
      "Guidance reference problems",
    ).toEqual([]);
  });

  test("[BN-M03] The lock icon takes its name from its own desc", async () => {
    expect(
      lockNameProblems(await rawMarkupFor("default-spanish")),
      "Lock name problems",
    ).toEqual([]);
  });
});

describe("mil variant", () => {
  test("[BN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("mil"));
  });

  test("[BN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "mil");
  });

  test("[BN-M02] The button controls the one guidance that directly follows its header", async () => {
    expect(
      guidanceReferenceProblems(await rawMarkupFor("mil")),
      "Guidance reference problems",
    ).toEqual([]);
  });

  test("[BN-M03] The lock icon takes its name from its own desc", async () => {
    expect(
      lockNameProblems(await rawMarkupFor("mil")),
      "Lock name problems",
    ).toEqual([]);
  });
});

describe("mil-spanish variant", () => {
  test("[BN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing", async () => {
    await expectValidMarkup(await rawMarkupFor("mil-spanish"));
  });

  test("[BN-M01] The rendered response has valid structure and unique IDs", async () => {
    await expectValidResponse(server.url, "mil-spanish");
  });

  test("[BN-M02] The button controls the one guidance that directly follows its header", async () => {
    expect(
      guidanceReferenceProblems(await rawMarkupFor("mil-spanish")),
      "Guidance reference problems",
    ).toEqual([]);
  });

  test("[BN-M03] The lock icon takes its name from its own desc", async () => {
    expect(
      lockNameProblems(await rawMarkupFor("mil-spanish")),
      "Lock name problems",
    ).toEqual([]);
  });
});

/** The .gov and .mil banners on one page, as a page of examples shows them. */
describe("consumer two banners example", () => {
  /**
   * Scenario: validate the Twig output of the default and .mil stories on one
   * page as raw text, before a DOM parser can repair it.
   * Expected: the markup is valid and every ID, including each lock icon's
   * title and desc IDs, appears once.
   */
  test(
    "[BN-M01-template] Original Twig markup has valid structure and unique IDs before DOM parsing",
    { tags: ["BN-LOCK-DUPLICATE-ID"] },
    async () => {
      await expectValidMarkup(await rawMarkupFor("two-banners"));
    },
  );

  /**
   * Scenario: validate the page the fixture serves with the default and .mil
   * stories on it.
   * Expected: the response is valid and every ID, including each lock icon's
   * title and desc IDs, appears once.
   */
  test(
    "[BN-M01] The rendered response has valid structure and unique IDs",
    { tags: ["BN-LOCK-DUPLICATE-ID"] },
    async () => {
      await expectValidResponse(server.url, "two-banners");
    },
  );

  test("[BN-M02] Each button controls the one guidance that directly follows its header", async () => {
    expect(
      guidanceReferenceProblems(await rawMarkupFor("two-banners")),
      "Guidance reference problems",
    ).toEqual([]);
  });

  /**
   * Scenario: follow each lock icon's aria-labelledby on the page with the
   * default and .mil stories.
   * Expected: each lock takes its name from the desc inside its own svg,
   * never from the other banner's.
   */
  test(
    "[BN-M03] Each lock icon takes its name from its own desc",
    { tags: ["BN-LOCK-DUPLICATE-ID"] },
    async () => {
      expect(
        lockNameProblems(await rawMarkupFor("two-banners")),
        "Lock name problems",
      ).toEqual([]);
    },
  );
});

describe("negative controls", () => {
  /**
   * Scenario: a button with two aria-controls attributes, validated as raw
   * text and then parsed by JSDOM.
   * Expected: validation rejects the duplicate attribute, which JSDOM would
   * silently drop.
   */
  test(
    "[BN-M01-template] A duplicate attribute that parsing would drop fails validation",
    { tags: ["control"] },
    async () => {
      const raw =
        '<button type="button" aria-controls="gov-banner-default" aria-controls="other">Here’s how you know</button><div id="gov-banner-default"></div><div id="other"></div>';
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
   * Scenario: the default story rendered twice on one page.
   * Expected: validation rejects the repeated guidance ID.
   */
  test(
    "[BN-M01] A banner rendered twice fails validation",
    { tags: ["control"] },
    async () => {
      const markup = await rawMarkupFor("default");
      await expectRuleViolation(`${markup}${markup}`, "no-dup-id");
    },
  );

  /**
   * Scenario: a div directly inside a guidance paragraph.
   * Expected: validation rejects the paragraph's content.
   */
  test(
    "[BN-M01] A div inside a guidance paragraph fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        "<p><strong>Official websites use .gov</strong><div>A .gov website</div></p>",
        "no-implicit-close",
      );
    },
  );

  /**
   * Scenario: a button whose aria-controls names no element.
   * Expected: validation rejects the missing reference.
   */
  test(
    "[BN-M01] An aria-controls value that names nothing fails validation",
    { tags: ["control"] },
    async () => {
      await expectRuleViolation(
        '<button type="button" aria-controls="gov-banner-default">Here’s how you know</button>',
        "no-missing-references",
      );
    },
  );

  /**
   * Scenario: the default story with its guidance moved before its header.
   * Expected: the reference check rejects the guidance that no longer
   * follows the header.
   */
  test(
    "[BN-M02] Guidance that does not follow its header fails the reference check",
    { tags: ["control"] },
    async () => {
      const dom = new JSDOM(await rawMarkupFor("default"));
      const guidance = dom.window.document.querySelector("#gov-banner-default");
      guidance.parentElement.prepend(guidance);
      const html = dom.serialize();
      dom.window.close();
      expect(guidanceReferenceProblems(html)).toEqual([
        "Guidance gov-banner-default does not directly follow its header",
      ]);
    },
  );

  /**
   * Scenario: the default story with a second lock icon whose aria-labelledby
   * still names the first lock's desc.
   * Expected: the lock name check rejects the second lock.
   */
  test(
    "[BN-M03] A lock named by another lock's desc fails the lock name check",
    { tags: ["control"] },
    async () => {
      const dom = new JSDOM(await rawMarkupFor("default"));
      const lock = dom.window.document.querySelector(".usa-banner__lock-image");
      const copy = lock.cloneNode(true);
      for (const element of copy.querySelectorAll("[id]"))
        element.id = `${element.id}-copy`;
      lock.after(copy);
      const html = dom.serialize();
      dom.window.close();
      expect(lockNameProblems(html)).toEqual([
        "Lock 2 takes its name from another lock",
      ]);
    },
  );
});

describe("positive controls", () => {
  /** The default and .mil stories on one page, the .mil lock's IDs renamed. */
  async function twoBannersWithOwnLockIds() {
    return `${await rawMarkupFor("default")}${(
      await rawMarkupFor("mil")
    ).replaceAll("banner-lock-", "banner-lock-mil-")}`;
  }

  /**
   * Scenario: the default and .mil stories on one page, with the .mil lock's
   * IDs and aria-labelledby renamed, as an ID built from banner.id would be.
   * Expected: the validation check accepts the corrected markup, so its
   * failure on the shipped markup is the markup's.
   */
  test(
    "[BN-M01-template] A second lock with IDs of its own passes the validation check",
    { tags: ["control"] },
    async () => {
      await expectValidMarkup(await twoBannersWithOwnLockIds());
    },
  );

  /**
   * Scenario: the default and .mil stories on one page, with the .mil lock's
   * IDs and aria-labelledby renamed, as an ID built from banner.id would be.
   * Expected: the lock name check accepts the corrected markup, so its
   * failure on the shipped markup is the markup's.
   */
  test(
    "[BN-M03] A second lock with IDs of its own passes the lock name check",
    { tags: ["control"] },
    async () => {
      expect(
        lockNameProblems(await twoBannersWithOwnLockIds()),
        "Lock name problems",
      ).toEqual([]);
    },
  );
});
