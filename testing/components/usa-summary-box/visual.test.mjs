import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import {
  expectEachTextContrast,
  expectFocusRingContrastOnFocused,
  expectPaintContrast,
  expectTextContrast,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext } from "#support/isolation.mjs";
import {
  expectEachLinkUnderlined,
  expectFocusPaintedOnEveryLink,
} from "#components/usa-summary-box/paint.mjs";
import {
  expectEachLinkOnOneLine,
  labels,
  links,
  walkLinks,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Scenario: at 1280px, where every link fits on one line, Tab through every
 * link, sampling the pixels just inside and just outside each focus ring.
 * Expected: the ring contrasts at least 3:1 with both.
 */
async function expectFocusRingContrastOnEveryLink(page) {
  await page.setViewportSize(desktopContext.viewport);
  await expectEachLinkOnOneLine(page);
  await walkLinks(page, () => expectFocusRingContrastOnFocused(page));
}

/**
 * Scenario: read the heading and each list item's own text color against the
 * summary box background.
 * Expected: each is at least 4.5:1.
 */
async function expectBoxTextContrast(page) {
  await expectEachTextContrast(
    page.locator(".usa-summary-box__heading, .usa-summary-box li"),
    { minimumCount: 5 },
  );
}

/**
 * Scenario: every link idle, then each hovered in turn, on links whose page
 * the browser has not visited.
 * Expected: its text is at least 4.5:1 against its background in both
 * states.
 */
async function expectLinkTextContrast(page) {
  const all = await page.locator(links).all();
  expect(all.length, "Links").toBe(labels.length);
  for (const link of all) await expectTextContrast(link);
  for (const link of all) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
}

/** The CSS that removes link text and underline paint, leaving the box behind. */
const hideLinkText =
  ".usa-summary-box__link { color: transparent !important; }";

/**
 * Scenario: on the story's links, whose empty href is the page itself and so
 * shows as visited, remove each link's text paint and compare the pixels,
 * with every link idle and then with each hovered in turn. The browser hides
 * the visited color from computed styles, so only pixels show it.
 * Expected: the strongest glyph pixel is at least 4.5:1 against the box
 * behind it in both states.
 */
async function expectVisitedLinkContrast(page) {
  const all = page.locator(links);
  for (const [index, label] of labels.entries())
    await expectPaintContrast(
      page,
      all.nth(index),
      hideLinkText,
      `Visited link "${label}"`,
      { minimum: 4.5, glyph: true },
    );
  for (const [index, label] of labels.entries()) {
    await all.nth(index).hover();
    await expectPaintContrast(
      page,
      all.nth(index),
      hideLinkText,
      `Hovered visited link "${label}"`,
      { minimum: 4.5, glyph: true },
    );
  }
  await page.mouse.move(0, 0);
}

describe("default variant", () => {
  test("[SB-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectFocusPaintedOnEveryLink(page);
  });

  /**
   * Scenario: at 1280px, Tab through every link and sample the pixels inside
   * and outside each focus ring.
   * Expected: the ring contrasts at least 3:1 with the box fill on both
   * sides.
   */
  test(
    "[SB-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SB-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSummaryBox }) => {
      await openSummaryBox("default");
      await expectFocusRingContrastOnEveryLink(page);
    },
  );

  test("[SB-V03] Heading and item text has at least 4.5:1 contrast", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectBoxTextContrast(page);
  });

  test("[SB-V04-visited] Visited link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectVisitedLinkContrast(page);
  });

  test("[SB-V05] Every link is underlined idle and hovered", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectEachLinkUnderlined(page);
  });
});

describe("linked configuration", () => {
  test("[SB-V04] Link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("linked");
    await expectLinkTextContrast(page);
  });

  test("[SB-V05] Every link is underlined idle and hovered", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("linked");
    await expectEachLinkUnderlined(page);
  });

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through every link comparing screenshots before and after each Tab.
   * Expected: forced colors apply and every link paints its focus ring color
   * around its label, on each line of the link that wraps.
   */
  test(
    "[SB-V06] Forced colors keep a focus ring on every link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSummaryBox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSummaryBox("linked");
      await expectForcedColorsApplied(page);
      await expectFocusPaintedOnEveryLink(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, at 1280px, screenshot each link
   * idle and hovered.
   * Expected: forced colors apply and an underline runs across each label.
   */
  test(
    "[SB-V06] Forced colors keep every link underlined",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSummaryBox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSummaryBox("linked");
      await expectForcedColorsApplied(page);
      await expectEachLinkUnderlined(page);
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the focus ring from every link, then run the focus paint
   * check.
   * Expected: the check rejects the first link's missing ring.
   */
  test("[SB-V01] A link without a focus ring fails the focus paint check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box__link:focus { outline: none !important; }",
    });
    await expect(expectFocusPaintedOnEveryLink(page)).rejects.toThrow(
      /Outline style on a "find shelter"/,
    );
  });

  /**
   * Scenario: make the third link's focus ring transparent, then run the
   * focus paint check.
   * Expected: the check rejects the link because focus paints no visible
   * pixels.
   */
  test("[SB-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box li:nth-child(3) .usa-summary-box__link:first-child:focus { outline-color: transparent !important; }",
    });
    await expect(expectFocusPaintedOnEveryLink(page)).rejects.toThrow(
      /Keyboard focus must paint visible pixels/,
    );
  });

  /**
   * Scenario: below 480px, cover the start of the second item's last line
   * with a patch of the box color, then run the focus paint check. At 320px
   * the second link wraps, so the patch hides the left end of its second
   * line.
   * Expected: the check rejects that line's missing ring.
   */
  test("[SB-V01] A wrapped link with its second line covered fails the focus paint check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        "@media (max-width: 480px) { .usa-summary-box li:nth-child(2) { position: relative; } .usa-summary-box li:nth-child(2)::after { content: ''; position: absolute; left: -0.5rem; bottom: 0; width: 3rem; height: 1.25em; background: rgb(231, 246, 248); } }",
    });
    await expect(expectFocusPaintedOnEveryLink(page)).rejects.toThrow(
      /Line 2 of "your community’s warning system" must show the focus ring at its left end/,
    );
  });

  /**
   * Scenario: color every link's focus ring pale blue on the light blue box,
   * then run the ring contrast check.
   * Expected: the check rejects the pale ring's own contrast, naming its
   * color.
   */
  test("[SB-V02] A pale focus ring fails the ring contrast check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box__link:focus { outline-color: rgb(217, 232, 246) !important; }",
    });
    await expect(expectFocusRingContrastOnEveryLink(page)).rejects.toThrow(
      /Focus ring contrast with the color inside a "find shelter": rgb\(217,232,246\)/,
    );
  });

  /**
   * Scenario: color the list item text light gray, then run the text contrast
   * check.
   * Expected: the check rejects the item text below 4.5:1.
   */
  test("[SB-V03] Pale item text fails the text contrast check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box li { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectBoxTextContrast(page)).rejects.toThrow(
      /"If you are under a winter storm warning, .*" must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: color the link text light gray on links whose page the browser
   * has not visited, then run the link text contrast check.
   * Expected: the check rejects the first link's text below 4.5:1.
   */
  test("[SB-V04] Pale link text fails the link text contrast check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("linked");
    await page.addStyleTag({
      content:
        ".usa-summary-box__link { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectLinkTextContrast(page)).rejects.toThrow(
      /"find shelter" must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: color visited links light gray, which computed styles never
   * report, then run the visited link contrast check.
   * Expected: the check rejects the first link's painted text below 4.5:1.
   */
  test("[SB-V04-visited] Pale visited link text fails the visited link contrast check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box__link:visited { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectVisitedLinkContrast(page)).rejects.toThrow(
      /Visited link "find shelter" contrast/,
    );
  });

  /**
   * Scenario: color hovered visited links light gray, leaving idle visited
   * links as shipped, then run the visited link contrast check.
   * Expected: the check passes every idle link and rejects the first link's
   * hovered text below 4.5:1.
   */
  test("[SB-V04-visited] Pale hovered visited link text fails the visited link contrast check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box__link:visited:hover { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectVisitedLinkContrast(page)).rejects.toThrow(
      /Hovered visited link "find shelter" contrast/,
    );
  });

  /**
   * Scenario: remove the underline from every link, then run the underline
   * check.
   * Expected: the check rejects the first link, which shows no underline.
   */
  test("[SB-V05] A link without an underline fails the underline check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content: ".usa-summary-box__link { text-decoration: none !important; }",
    });
    await expect(expectEachLinkUnderlined(page)).rejects.toThrow(
      '"find shelter" idle must paint an underline across its label',
    );
  });

  /**
   * Scenario: with forced colors emulated, remove the focus ring from every
   * link only in forced colors, then run the focus paint check.
   * Expected: forced colors apply and the check rejects the first link's
   * missing ring.
   */
  test(
    "[SB-V06] A link that drops its focus ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSummaryBox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSummaryBox("linked");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          "@media (forced-colors: active) { .usa-summary-box__link:focus { outline: none !important; } }",
      });
      await expect(expectFocusPaintedOnEveryLink(page)).rejects.toThrow(
        /Outline style on a "find shelter"/,
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, remove the underline from every
   * link only in forced colors, then run the underline check.
   * Expected: forced colors apply and the check rejects the first link.
   */
  test(
    "[SB-V06] A link that drops its underline in forced colors fails the underline check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSummaryBox }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSummaryBox("linked");
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          "@media (forced-colors: active) { .usa-summary-box__link { text-decoration: none !important; } }",
      });
      await expect(expectEachLinkUnderlined(page)).rejects.toThrow(
        '"find shelter" idle must paint an underline across its label',
      );
    },
  );
});

/**
 * Positive controls repair one paint detail the way USWDS could and prove
 * the check then accepts it, so a failing check measures the defect.
 * Scenario: the story with the repaired detail.
 * Expected: the check passes.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: color every link's focus ring primary-dark (#1a4480) on the
   * light blue box, then run the ring contrast check.
   * Expected: the check accepts the ring, so it can pass once the ring
   * contrasts with the box.
   */
  test("[SB-V02] A dark blue focus ring passes the ring contrast check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box__link:focus { outline-color: rgb(26, 68, 128) !important; }",
    });
    await expectFocusRingContrastOnEveryLink(page);
  });
});
