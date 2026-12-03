import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import {
  expectFocusRingContrastOnFocused,
  expectPaintContrast,
  expectTextContrast,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectLinksUnderlined,
  tabletViewport,
  wideViewport,
} from "#components/usa-identifier/assertions.mjs";
import {
  linksOf,
  textLinks,
  walkLinks,
} from "#components/usa-identifier/identifier.mjs";

/**
 * Scenario: at 1280px, where no link wraps, Tab through every link,
 * sampling the pixels just inside and just outside each focus ring.
 * Expected: each text link's ring contrasts at least 3:1 with both, and each
 * logo's ring contrasts at least 3:1 with the identifier surface outside it.
 * Inside, a logo's ring meets the agency's own logo artwork, and a text
 * link's first and last letters fill its box from side to side, so the
 * surface inside a text link's ring is read along its top and bottom.
 */
async function expectFocusRingContrastOnEveryLink(page, variant) {
  await page.setViewportSize(wideViewport);
  const layout = linksOf(variant);
  await walkLinks(page, variant, (index) =>
    expectFocusRingContrastOnFocused(
      page,
      layout[index].kind === "logo"
        ? { sides: ["outside"] }
        : { insideFrom: ["top", "bottom"] },
    ),
  );
}

/**
 * The identifier's text outside its links: the domain, the disclaimer's
 * own words and the USA.gov question.
 */
const plainText = [
  ".usa-identifier__identity-domain",
  ".usa-identifier__identity-disclaimer",
  ".usa-identifier__usagov-description",
];

/**
 * Scenario: the domain, the disclaimer and the USA.gov text, then every text
 * link idle, then each hovered in turn.
 * Expected: all text is at least 4.5:1 against the identifier's background,
 * and each link is in both states.
 */
async function expectTextContrastIdleAndHovered(page, variant) {
  for (const selector of plainText)
    await expectTextContrast(page.locator(selector));
  const all = await page.locator(textLinks).all();
  expect(all.length, "Text links").toBe(
    linksOf(variant).filter(({ kind }) => kind !== "logo").length,
  );
  for (const link of all) await expectTextContrast(link);
  for (const link of all) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
}

/**
 * Scenario: find the text links whose empty href points at the page itself,
 * which browsers style as visited, and for each compare the pixels with its
 * text shown and hidden. Computed styles report unvisited colors, so only
 * pixels show the visited color.
 * Expected: at least one link renders visited, and each such link's text
 * contrasts at least 4.5:1 with the background behind it.
 */
async function expectVisitedLinkContrast(page) {
  await page.mouse.move(0, 0);
  const all = page.locator(textLinks);
  const visited = await all.evaluateAll((elements) =>
    elements.flatMap((link, index) =>
      link.href === window.location.href ? [index] : [],
    ),
  );
  expect(visited.length, "Links to the page itself").toBeGreaterThan(0);
  for (const index of visited) {
    const link = all.nth(index);
    const label = (await link.textContent()).trim().replace(/\s+/g, " ");
    await link.evaluate((element) =>
      element.setAttribute("data-measured-link", ""),
    );
    await expectPaintContrast(
      page,
      link,
      "[data-measured-link] { visibility: hidden !important; }",
      `Visited link "${label}"`,
      { minimum: 4.5, glyph: true },
    );
    await link.evaluate((element) =>
      element.removeAttribute("data-measured-link"),
    );
  }
}

/**
 * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
 * through every link comparing screenshots before and after each Tab.
 * Expected: forced colors apply, and every logo and text link paints its
 * focus ring color on all four sides of each line it spans.
 */
async function expectForcedColorsFocusPainted(page, variant) {
  await expectForcedColorsApplied(page);
  await expectFocusPaintedOnEveryLink(page, variant);
}

/**
 * Scenario: with forced colors emulated, at 1280px, read the row of pixels
 * under each text link's label.
 * Expected: forced colors apply, and every text link keeps its underline in
 * the system palette.
 */
async function expectForcedColorsKeepUnderlines(page, variant) {
  await expectForcedColorsApplied(page);
  await expectLinksUnderlined(page, variant);
}

describe("default variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("default");
      await expectFocusPaintedOnEveryLink(page, "default", [wideViewport]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("default");
      await expectFocusPaintedOnEveryLink(page, "default", [tabletViewport]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every logo and link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectFocusPaintedOnEveryLink(page, "default", [narrowViewport]);
  });

  test("[ID-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectFocusRingContrastOnEveryLink(page, "default");
  });

  test("[ID-V03] Text has at least 4.5:1 contrast and links keep it idle and hovered", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectTextContrastIdleAndHovered(page, "default");
  });

  test("[ID-V04] Visited links keep at least 4.5:1 text contrast", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectVisitedLinkContrast(page);
  });

  test("[ID-V05] Every text link is underlined", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectLinksUnderlined(page, "default");
  });

  /**
   * Scenario: with forced colors emulated, read the row of pixels under each
   * text link's label at 1280px.
   * Expected: forced colors apply and every text link stays underlined.
   */
  test(
    "[ID-V06] Forced colors keep every text link underlined",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIdentifier }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIdentifier("default");
      await expectForcedColorsKeepUnderlines(page, "default");
    },
  );
});

describe("default-spanish variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("default-spanish");
      await expectFocusPaintedOnEveryLink(page, "default-spanish", [
        wideViewport,
      ]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("default-spanish");
      await expectFocusPaintedOnEveryLink(page, "default-spanish", [
        tabletViewport,
      ]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every logo and link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectFocusPaintedOnEveryLink(page, "default-spanish", [
      narrowViewport,
    ]);
  });

  test("[ID-V03] Text has at least 4.5:1 contrast and links keep it idle and hovered", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectTextContrastIdleAndHovered(page, "default-spanish");
  });

  test("[ID-V05] Every text link is underlined", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectLinksUnderlined(page, "default-spanish");
  });
});

describe("multiple-logos variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("multiple-logos");
      await expectFocusPaintedOnEveryLink(page, "multiple-logos", [
        wideViewport,
      ]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("multiple-logos");
      await expectFocusPaintedOnEveryLink(page, "multiple-logos", [
        tabletViewport,
      ]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every logo and link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectFocusPaintedOnEveryLink(page, "multiple-logos", [
      narrowViewport,
    ]);
  });

  test("[ID-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectFocusRingContrastOnEveryLink(page, "multiple-logos");
  });

  test("[ID-V03] Text has at least 4.5:1 contrast and links keep it idle and hovered", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectTextContrastIdleAndHovered(page, "multiple-logos");
  });

  test("[ID-V05] Every text link is underlined", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectLinksUnderlined(page, "multiple-logos");
  });

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through both logos and every link comparing screenshots before and after
   * each Tab.
   * Expected: forced colors apply and every logo and link paints its focus
   * ring color on all four sides of each line it spans.
   */
  test(
    "[ID-V08] Forced colors keep a focus ring on every logo and link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIdentifier }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIdentifier("multiple-logos");
      await expectForcedColorsFocusPainted(page, "multiple-logos");
    },
  );
});

describe("multiple-logos-spanish variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("multiple-logos-spanish");
      await expectFocusPaintedOnEveryLink(page, "multiple-logos-spanish", [
        wideViewport,
      ]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("multiple-logos-spanish");
      await expectFocusPaintedOnEveryLink(page, "multiple-logos-spanish", [
        tabletViewport,
      ]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every logo and link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectFocusPaintedOnEveryLink(page, "multiple-logos-spanish", [
      narrowViewport,
    ]);
  });

  test("[ID-V04] Visited links keep at least 4.5:1 text contrast", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectVisitedLinkContrast(page);
  });
});

describe("no-logos variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every link comparing screenshots before and after each Tab.
   * Expected: every link paints its focus ring color on all four sides,
   * including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("no-logos");
      await expectFocusPaintedOnEveryLink(page, "no-logos", [wideViewport]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every link comparing screenshots before and after
   * each Tab.
   * Expected: every link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("no-logos");
      await expectFocusPaintedOnEveryLink(page, "no-logos", [tabletViewport]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectFocusPaintedOnEveryLink(page, "no-logos", [narrowViewport]);
  });

  test("[ID-V03] Text has at least 4.5:1 contrast and links keep it idle and hovered", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectTextContrastIdleAndHovered(page, "no-logos");
  });
});

describe("no-logos-spanish variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every link comparing screenshots before and after each Tab.
   * Expected: every link paints its focus ring color on all four sides,
   * including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("no-logos-spanish");
      await expectFocusPaintedOnEveryLink(page, "no-logos-spanish", [
        wideViewport,
      ]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every link comparing screenshots before and after
   * each Tab.
   * Expected: every link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("no-logos-spanish");
      await expectFocusPaintedOnEveryLink(page, "no-logos-spanish", [
        tabletViewport,
      ]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectFocusPaintedOnEveryLink(page, "no-logos-spanish", [
      narrowViewport,
    ]);
  });

  test("[ID-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectFocusRingContrastOnEveryLink(page, "no-logos-spanish");
  });
});

describe("taxpayer-disclaimer variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("taxpayer-disclaimer");
      await expectFocusPaintedOnEveryLink(page, "taxpayer-disclaimer", [
        wideViewport,
      ]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("taxpayer-disclaimer");
      await expectFocusPaintedOnEveryLink(page, "taxpayer-disclaimer", [
        tabletViewport,
      ]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every logo and link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectFocusPaintedOnEveryLink(page, "taxpayer-disclaimer", [
      narrowViewport,
    ]);
  });

  test("[ID-V04] Visited links keep at least 4.5:1 text contrast", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectVisitedLinkContrast(page);
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  /**
   * Scenario: at 1280px, where the required links take four columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links at the top of the third and fourth columns.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 1280px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("taxpayer-disclaimer-spanish");
      await expectFocusPaintedOnEveryLink(page, "taxpayer-disclaimer-spanish", [
        wideViewport,
      ]);
    },
  );

  /**
   * Scenario: at 640px, where the required links take two columns, Tab
   * through every logo and link comparing screenshots before and after
   * each Tab.
   * Expected: every logo and link paints its focus ring color on all four
   * sides, including the links on either side of the column break.
   */
  test(
    "[ID-V01] Keyboard focus paints a ring on every logo and link at 640px",
    { tags: ["ID-WEBKIT-COLUMN-FOCUS-RING"] },
    async ({ page, openIdentifier }) => {
      await openIdentifier("taxpayer-disclaimer-spanish");
      await expectFocusPaintedOnEveryLink(page, "taxpayer-disclaimer-spanish", [
        tabletViewport,
      ]);
    },
  );

  test("[ID-V01] Keyboard focus paints a ring on every logo and link at 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectFocusPaintedOnEveryLink(page, "taxpayer-disclaimer-spanish", [
      narrowViewport,
    ]);
  });

  test("[ID-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectFocusRingContrastOnEveryLink(
      page,
      "taxpayer-disclaimer-spanish",
    );
  });

  test("[ID-V03] Text has at least 4.5:1 contrast and links keep it idle and hovered", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectTextContrastIdleAndHovered(page, "taxpayer-disclaimer-spanish");
  });

  test("[ID-V05] Every text link is underlined", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectLinksUnderlined(page, "taxpayer-disclaimer-spanish");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the focus ring from the logo links, then run the focus
   * paint check.
   * Expected: the check rejects the first logo's missing ring.
   */
  test("[ID-V01] A logo without a focus ring fails the focus paint check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await page.addStyleTag({
      content: ".usa-identifier__logo:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "multiple-logos"),
    ).rejects.toThrow(/1280px: Link 1, "<Parent agency> logo": Outline style/);
  });

  /**
   * Scenario: make the required links' focus ring transparent, then run the
   * focus paint check.
   * Expected: the check rejects the first required link because focus
   * paints no visible pixels.
   */
  test("[ID-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-link:focus { outline-color: transparent !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow(/Keyboard focus must paint visible pixels/);
  });

  /**
   * Scenario: pull each required link item up over the one before it with
   * the identifier's opaque background, then run the focus paint check.
   * Expected: the check rejects the covered edge of the focus ring.
   */
  test("[ID-V01] A link covering its neighbor's focus ring fails the focus paint check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-links-item { position: relative; background: rgb(27, 27, 27); margin-top: -12px; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow(/edge of the focus ring/);
  });

  /**
   * Scenario: at 320px only, lay an opaque block over the start of the
   * disclaimer's last line, where the agency link wraps to, then run the
   * focus paint check.
   * Expected: the check accepts the ring on the link's first line and
   * rejects the covered ring on its second line.
   */
  test("[ID-V01] A covered ring on a wrapped link's second line fails the focus paint check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        "@media (max-width: 479px) { .usa-identifier__identity { position: relative; } .usa-identifier__identity::after { content: ''; position: absolute; left: 0; bottom: 0; width: 100px; height: 30px; background: rgb(27, 27, 27); } }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default", [narrowViewport]),
    ).rejects.toThrow(/320px: Link 2, "<Parent agency>": .* line 2 of 2: /);
  });

  /**
   * Scenario: color the focus ring dark gray on the identifier's dark
   * background, then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test("[ID-V02] A dark focus ring fails the ring contrast check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier a:focus { outline-color: rgb(60, 60, 60) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryLink(page, "default"),
    ).rejects.toThrow(
      /Link 1, "<Parent agency> logo": Focus ring contrast with the color outside/,
    );
  });

  /**
   * Scenario: color the required link text dark gray on the identifier's
   * dark background, then run the text contrast check.
   * Expected: the check rejects the link text below 4.5:1.
   */
  test("[ID-V03] Dark required link text fails the text contrast check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-link { color: rgb(90, 90, 90) !important; }",
    });
    await expect(
      expectTextContrastIdleAndHovered(page, "default"),
    ).rejects.toThrow(/must contrast at least 4\.5:1 with its background/);
  });

  /**
   * Scenario: color only hovered required links dark gray, then run the
   * text contrast check.
   * Expected: the check accepts the idle links and rejects the first hovered
   * required link.
   */
  test("[ID-V03] Dark hovered link text fails the text contrast check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-link:hover { color: rgb(90, 90, 90) !important; }",
    });
    await expect(
      expectTextContrastIdleAndHovered(page, "default"),
    ).rejects.toThrow(/\(hovered\) must contrast at least 4\.5:1/);
  });

  /**
   * Scenario: color visited links dark gray, a color computed styles never
   * report, then run the visited contrast check.
   * Expected: the check rejects the first visited link, which proves the
   * links to the page itself render as visited.
   */
  test("[ID-V04] Dark visited link text fails the visited contrast check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier a:visited { color: rgb(60, 60, 60) !important; }",
    });
    await expect(expectVisitedLinkContrast(page)).rejects.toThrow(
      /Visited link "<Parent agency>" contrast/,
    );
  });

  /**
   * Scenario: remove the required links' underline, then run the underline
   * check.
   * Expected: the check rejects the first required link's bare label.
   */
  test("[ID-V05] A link without its underline fails the underline check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-link { text-decoration: none !important; }",
    });
    await expect(expectLinksUnderlined(page, "default")).rejects.toThrow(
      '"About <Parent shortname>" must paint an underline across its label',
    );
  });

  /**
   * Scenario: with forced colors emulated, remove the logo links' focus
   * ring, then run the forced-colors focus check.
   * Expected: the check rejects the missing focus ring.
   */
  test(
    "[ID-V08] A missing focus ring fails the forced-colors focus check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIdentifier }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIdentifier("multiple-logos");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: ".usa-identifier__logo:focus { outline: none !important; }",
      });
      await expect(
        expectForcedColorsFocusPainted(page, "multiple-logos"),
      ).rejects.toThrow(
        /1280px: Link 1, "<Parent agency> logo": Outline style/,
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, remove the disclaimer links'
   * underline, then run the forced-colors underline check.
   * Expected: the check rejects the agency link that differs from the
   * sentence around it by nothing but its system color.
   */
  test(
    "[ID-V06] A link without its underline fails the forced-colors underline check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openIdentifier }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openIdentifier("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          ".usa-identifier__identity-disclaimer a { text-decoration: none !important; }",
      });
      await expect(
        expectForcedColorsKeepUnderlines(page, "default"),
      ).rejects.toThrow('"<Parent agency>" must paint an underline');
    },
  );
});
