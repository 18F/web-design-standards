import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import {
  expectFocusRingContrastOnFocused,
  expectTextContrast,
  expectUnderlinePainted,
  expectVisitedTextContrast,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  currentItem,
  fullViewport,
  links,
  parentLink,
  tabThroughTrail,
  trails,
  walkLinks,
} from "#components/usa-breadcrumb/breadcrumb.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectFocusPaintedWhereTabLands,
  expectIconsContrast,
  expectParentFocusPainted,
} from "#components/usa-breadcrumb/assertions.mjs";

/**
 * Scenario: at 1280px, Tab through every link; at 320px, Tab until focus
 * reaches the parent link. Sample the pixels just inside and just outside
 * each focus ring.
 * Expected: each ring contrasts at least 3:1 with both.
 */
async function expectFocusRingContrastOnEveryLink(page, variant) {
  await page.setViewportSize(fullViewport);
  await walkLinks(page, variant, () => expectFocusRingContrastOnFocused(page));
  await page.setViewportSize(narrowViewport);
  const parent = trails[variant].links.length - 1;
  const reached = await tabThroughTrail(page, (index) =>
    index === parent ? expectFocusRingContrastOnFocused(page) : undefined,
  );
  expect(reached, "Links Tab reaches at 320px").toContain(parent);
}

/**
 * Scenario: at 1280px, every link idle, then each hovered in turn, and the
 * current page.
 * Expected: each text is at least 4.5:1 against its background.
 */
async function expectTrailTextContrast(page, variant) {
  await page.setViewportSize(fullViewport);
  const all = await page.locator(links).all();
  expect(all.length, "Links").toBe(trails[variant].links.length);
  for (const link of all) await expectTextContrast(link);
  for (const link of all) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
  await expectTextContrast(page.locator(currentItem), { state: "current" });
}

/**
 * Scenario: at 1280px, with every link pointed at the test page itself and
 * shown visited, read each link's painted text idle, then hovered.
 * Expected: each paints the color its :visited rules declare, at least 4.5:1
 * against its background.
 */
async function expectVisitedLinkContrast(page, variant) {
  await page.setViewportSize(fullViewport);
  await expectVisitedTextContrast(page, page.locator(links), {
    minimumCount: trails[variant].links.length,
  });
}

// The text of each link, which carries the underline: USWDS turns the
// underline off on the link and on for the span inside it.
const linkText = `${links} span`;

/**
 * Scenario: with the pointer away from the trail, scan the rows under each
 * link's text at 1280px and under the parent link's text at 320px, then read
 * the text decoration of the current page and everything inside it.
 * Expected: an underline runs across each link's text, and the current page
 * has none, so links and the current page differ by more than color.
 */
async function expectLinksNotColorOnly(page, variant) {
  await page.mouse.move(0, 0);
  await page.setViewportSize(fullViewport);
  const texts = page.locator(linkText);
  for (const [index, label] of trails[variant].links.entries())
    await expectUnderlinePainted(page, texts.nth(index), `"${label}"`);
  await page.setViewportSize(narrowViewport);
  await expectUnderlinePainted(
    page,
    page.locator(`${parentLink} span`),
    "The parent link at 320px",
  );
  const decorations = await page
    .locator(currentItem)
    .evaluate((item) =>
      [item, ...item.querySelectorAll("*")].map(
        (element) => getComputedStyle(element).textDecorationLine,
      ),
    );
  expect(
    decorations.filter((line) => line !== "none"),
    "Text decoration on the current page",
  ).toEqual([]);
}

describe("default variant", () => {
  test("[BC-V01] Keyboard focus paints a ring on every link at 1280px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectFocusPaintedOnEveryLink(page, "default");
  });

  /**
   * The collapsed trail keeps Home and Federal Contracting off screen but in
   * the Tab order, so their rings paint nowhere visible.
   * Scenario: at 320px, where only the parent link shows, Tab from the
   * sentinel before the breadcrumb until focus leaves it, comparing
   * screenshots before and after each Tab.
   * Expected: Tab reaches the parent link, and every link Tab lands on paints
   * its focus ring color on all four sides inside the viewport.
   */
  test(
    "[BC-V01-mobile] Keyboard focus paints a visible ring wherever Tab lands at 320px",
    { tags: ["BC-COLLAPSED-LINK-FOCUS-HIDDEN"] },
    async ({ page, openBreadcrumb }) => {
      await openBreadcrumb("default");
      await expectFocusPaintedWhereTabLands(page, "default");
    },
  );

  test("[BC-V02] Focus rings have at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectFocusRingContrastOnEveryLink(page, "default");
  });

  test("[BC-V03] Link and current page text have at least 4.5:1 contrast", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectTrailTextContrast(page, "default");
  });

  test("[BC-V03-visited] Visited link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectVisitedLinkContrast(page, "default");
  });

  test("[BC-V04] Links are underlined and the current page is not at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectLinksNotColorOnly(page, "default");
  });

  test("[BC-V05] Separators and the back arrow have at least 3:1 contrast", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectIconsContrast(page, "default");
  });

  /**
   * The icons are a background color under a mask, which forced colors
   * replace with the page color, so they vanish.
   * Scenario: with forced colors emulated, hide each separator at 1280px and
   * the back arrow at 320px, comparing the pixels.
   * Expected: forced colors apply, and each icon still paints and contrasts
   * at least 3:1 with the system colors behind it.
   */
  test(
    "[BC-V07] Forced colors keep the separators and the back arrow visible",
    { tags: ["BC-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openBreadcrumb }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBreadcrumb("default");
      await expectForcedColorsApplied(page);
      await expectIconsContrast(page, "default");
    },
  );
});

describe("truncate variant", () => {
  test("[BC-V01] Keyboard focus paints a ring on every link at 1280px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectFocusPaintedOnEveryLink(page, "truncate");
  });

  test("[BC-V02] Focus rings have at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectFocusRingContrastOnEveryLink(page, "truncate");
  });

  test("[BC-V03] Link and current page text have at least 4.5:1 contrast", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectTrailTextContrast(page, "truncate");
  });

  test("[BC-V03-visited] Visited link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectVisitedLinkContrast(page, "truncate");
  });

  test("[BC-V04] Links are underlined and the current page is not at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectLinksNotColorOnly(page, "truncate");
  });

  test("[BC-V05] Separators and the back arrow have at least 3:1 contrast", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectIconsContrast(page, "truncate");
  });
});

describe("metadata integration", () => {
  test("[BC-V01] Keyboard focus paints a ring on every link at 1280px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectFocusPaintedOnEveryLink(page, "metadata");
  });

  test("[BC-V02] Focus rings have at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectFocusRingContrastOnEveryLink(page, "metadata");
  });

  test("[BC-V03] Link and current page text have at least 4.5:1 contrast", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectTrailTextContrast(page, "metadata");
  });

  test("[BC-V04] Links are underlined and the current page is not at 1280px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectLinksNotColorOnly(page, "metadata");
  });

  /**
   * The forced-colors focus checks use this integration: its links point at
   * `javascript:void(0);`, which is never visited. The stories' empty links
   * point at the test page itself, and Firefox paints a visited link's
   * forced-colors focus ring in a color its computed style hides. The
   * wrapped lines touch, and the backplate the browser paints behind the
   * current page's text covers the bottom of each ring.
   * Scenario: with forced colors emulated, at 1280px, where the current page
   * wraps onto its own line below the links, Tab through every link
   * comparing screenshots before and after each Tab.
   * Expected: forced colors apply, and every link paints its focus ring
   * color on all four sides, its bottom edge not covered by the backplate
   * behind the current page's text.
   */
  test(
    "[BC-V06] Forced colors keep a focus ring on every link at 1280px",
    { tags: ["BC-WRAP-FOCUS-OBSCURED-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openBreadcrumb }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBreadcrumb("metadata");
      await expectForcedColorsApplied(page);
      await expectFocusPaintedOnEveryLink(page, "metadata");
    },
  );

  /**
   * Scenario: with forced colors emulated, at 320px, where only the parent
   * link shows, Tab until focus reaches it, comparing screenshots before and
   * after that Tab.
   * Expected: forced colors apply, and the parent link paints its focus ring
   * color on all four sides.
   */
  test(
    "[BC-V06] Forced colors keep a focus ring on the parent link at 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openBreadcrumb }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBreadcrumb("metadata");
      await expectForcedColorsApplied(page);
      await expectParentFocusPainted(page, "metadata");
    },
  );
});

/**
 * Negative controls break one paint detail and prove the named check
 * rejects it.
 * Scenario: an example with one paint detail broken, as each control
 * describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the focus ring from the "Federal Contracting" link, then
   * run the focus paint check.
   * Expected: the check rejects that link's missing ring.
   */
  test("[BC-V01] A link without a focus ring fails the focus paint check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item:nth-child(2) a:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow(/Outline style on a "Federal Contracting"/);
  });

  /**
   * Scenario: make the links' focus ring transparent, then run the focus
   * paint check.
   * Expected: the check rejects the first link because focus paints no
   * visible pixels.
   */
  test("[BC-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__link:focus { outline-color: transparent !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "metadata"),
    ).rejects.toThrow(/Keyboard focus must paint visible pixels/);
  });

  /**
   * Scenario: at 320px, move the parent link's focus ring 2000px out to the
   * left with a negative offset, then run the 320px focus check.
   * Expected: the check rejects the ring painted outside the viewport.
   */
  test("[BC-V01-mobile] A focus ring pushed off screen fails the 320px focus check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item { position: static !important; } .usa-breadcrumb__list-item:nth-last-child(2) a:focus { position: relative; left: -2000px; }",
    });
    await expect(
      expectFocusPaintedWhereTabLands(page, "default"),
    ).rejects.toThrow("The ring must be inside the viewport");
  });

  /**
   * Scenario: color the parent link's focus ring pale blue on the white
   * page, then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test("[BC-V02] A pale focus ring fails the ring contrast check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item:nth-child(3) a:focus { outline-color: rgb(217, 232, 246) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryLink(page, "default"),
    ).rejects.toThrow(/Focus ring contrast with the color/);
  });

  /**
   * Scenario: color the current page text light gray, then run the text
   * contrast check.
   * Expected: the check rejects the current page text below 4.5:1.
   */
  test("[BC-V03] Pale current page text fails the text contrast check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item:last-child { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectTrailTextContrast(page, "default")).rejects.toThrow(
      /\(current\) must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: color visited links light gray, then run the visited text
   * contrast check.
   * Expected: the check rejects "Home", visited, below 4.5:1.
   */
  test("[BC-V03-visited] A pale visited link fails the visited text contrast check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__link:visited { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectVisitedLinkContrast(page, "default")).rejects.toThrow(
      /"Home" \(visited\) must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: remove the underline from the link text, then run the
   * non-color link check.
   * Expected: the check rejects "Home", which no longer paints an underline.
   */
  test("[BC-V04] A trail of links without an underline fails the non-color link check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__link span { text-decoration: none !important; }",
    });
    await expect(expectLinksNotColorOnly(page, "default")).rejects.toThrow(
      '"Home" must paint an underline across its label',
    );
  });

  /**
   * Scenario: underline the current page like a link, then run the non-color
   * link check.
   * Expected: the check rejects the current page's underline.
   */
  test("[BC-V04] An underlined current page fails the non-color link check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item:last-child span { text-decoration: underline !important; }",
    });
    await expect(expectLinksNotColorOnly(page, "metadata")).rejects.toThrow(
      "Text decoration on the current page",
    );
  });

  /**
   * Scenario: color the separators light gray on the white page, then run
   * the icon contrast check.
   * Expected: the check rejects the first separator's contrast.
   */
  test("[BC-V05] A pale separator fails the icon contrast check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item:not(:last-child)::after { background-color: rgb(220, 222, 224) !important; }",
    });
    await expect(expectIconsContrast(page, "default")).rejects.toThrow(
      /The separator after "Home" contrast/,
    );
  });

  /**
   * Scenario: hide the back arrow, then run the icon contrast check.
   * Expected: the check rejects the back arrow, which paints nothing.
   */
  test("[BC-V05] A hidden back arrow fails the icon contrast check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await page.addStyleTag({
      content: ".usa-breadcrumb__link::before { display: none !important; }",
    });
    await expect(expectIconsContrast(page, "truncate")).rejects.toThrow(
      "The back arrow must be painted",
    );
  });

  /**
   * Scenario: with forced colors emulated, remove the focus ring from the
   * links, then run the forced-colors focus check at 320px.
   * Expected: the check rejects the missing focus ring on the parent link.
   */
  test(
    "[BC-V06] A missing focus ring fails the forced-colors focus check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openBreadcrumb }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBreadcrumb("metadata");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content: ".usa-breadcrumb__link:focus { outline: none !important; }",
      });
      await expect(expectParentFocusPainted(page, "metadata")).rejects.toThrow(
        /Outline style on a "Contracting assistance programs"/,
      );
    },
  );
});

/**
 * Positive controls repair one paint detail the way USWDS could and prove
 * the check then accepts it, so a failing check measures the defect.
 * Scenario: an example with one detail repaired, as each control describes.
 * Expected: the named check accepts the repaired example.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: at 320px, bring each collapsed crumb back into the trail while
   * focus is inside it, then run the 320px focus check.
   * Expected: the check accepts every link Tab lands on, whose ring now
   * paints inside the viewport.
   */
  test("[BC-V01-mobile] A crumb shown while focused passes the 320px focus check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item:focus-within { position: static !important; }",
    });
    await expectFocusPaintedWhereTabLands(page, "default");
  });

  /**
   * Scenario: with forced colors emulated, leave a 4px gap below each crumb
   * so wrapped lines no longer touch, then run the forced-colors focus check
   * at 1280px.
   * Expected: the check accepts every link, whose ring the next line's
   * backplate no longer covers.
   */
  test(
    "[BC-V06] A trail with a gap between lines passes the forced-colors focus check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openBreadcrumb }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBreadcrumb("metadata");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          ".usa-breadcrumb__list-item { margin-bottom: 0.25rem !important; }",
      });
      await expectFocusPaintedOnEveryLink(page, "metadata");
    },
  );

  /**
   * Scenario: with forced colors emulated, paint the separators and the back
   * arrow in the ButtonText system color, then run the forced-colors icon
   * check.
   * Expected: the check accepts the icons, so it can pass once they survive
   * forced colors.
   */
  test(
    "[BC-V07] A trail with icons painted in ButtonText passes the forced-colors icon check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openBreadcrumb }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openBreadcrumb("default");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          ".usa-breadcrumb__list-item:not(:last-child)::after, .usa-breadcrumb__link::before { background-color: ButtonText !important; }",
      });
      await expectIconsContrast(page, "default");
    },
  );
});
