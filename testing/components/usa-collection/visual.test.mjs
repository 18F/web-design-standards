import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import {
  expectEachTextContrast,
  expectTextContrast,
  expectVisitedTextContrast,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  itemText,
  itemTextCount,
  layouts,
  links,
} from "#components/usa-collection/collection.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectFocusRingContrastOnEveryLink,
  expectLinksUnderlined,
} from "#components/usa-collection/assertions.mjs";

/**
 * Scenario: every title link idle, then each hovered in turn.
 * Expected: its text is at least 4.5:1 against its background in both
 * states.
 */
async function expectLinkTextContrast(page, variant) {
  const all = await page.locator(links).all();
  expect(all.length, "Title links").toBe(layouts[variant].length);
  for (const link of all) await expectTextContrast(link);
  for (const link of all) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
}

/**
 * Scenario: with every title link pointed at the test page itself and shown
 * visited, read each link's painted text idle, then hovered.
 * Expected: each paints the color its :visited rules declare, at least 4.5:1
 * against its background.
 */
async function expectVisitedLinkContrast(page, variant) {
  await expectVisitedTextContrast(page, page.locator(links), {
    minimumCount: layouts[variant].length,
  });
}

/**
 * Scenario: read the text and background colors of every description,
 * author, date, source, tag and calendar month and day.
 * Expected: each is at least 4.5:1, white on the New tag and the month
 * included.
 */
async function expectItemTextContrast(page, variant) {
  await expectEachTextContrast(page.locator(itemText), {
    minimumCount: itemTextCount(variant),
  });
}

/**
 * Scenario: with forced colors emulated, at 1280px and at 320px, Tab through
 * every title link reading the pixels where each focus ring sits.
 * Expected: forced colors apply, and every title link paints its focus ring
 * on all four sides.
 */
async function expectForcedColorsFocusPainted(page, variant) {
  await expectForcedColorsApplied(page);
  await expectFocusPaintedOnEveryLink(page, variant);
}

/**
 * Scenario: with forced colors emulated, at 1280px and at 320px, read the
 * pixels under each title link.
 * Expected: forced colors apply, and every title link keeps an unbroken
 * underline, which then tells links apart from text.
 */
async function expectForcedColorsUnderlined(page, variant) {
  await expectForcedColorsApplied(page);
  await expectLinksUnderlined(page, variant, { hovered: false });
}

describe("default variant", () => {
  test("[CL-V01] Keyboard focus paints a ring on every title link at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectFocusPaintedOnEveryLink(page, "default");
  });

  test("[CL-V02] Focus rings on one-line titles have at least 3:1 contrast with their surroundings", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectFocusRingContrastOnEveryLink(page, "default", {
      wrapped: false,
    });
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through the title links, comparing
   * the viewport before and after each Tab that lands on a title wrapped
   * onto several lines.
   * Expected: the ring contrasts at least 3:1 with every prevalent color
   * beside it, the underline of the line above included.
   */
  test(
    "[CL-V02-wrapped] Focus rings on wrapped titles have at least 3:1 contrast with their surroundings",
    { tags: ["CL-WRAPPED-TITLE-FOCUS-CONTRAST"] },
    async ({ page, openCollection }) => {
      await openCollection("default");
      await expectFocusRingContrastOnEveryLink(page, "default", {
        wrapped: true,
      });
    },
  );

  test("[CL-V03] Title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectLinkTextContrast(page, "default");
  });

  test("[CL-V03-visited] Visited title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectVisitedLinkContrast(page, "default");
  });

  test("[CL-V04] Descriptions, authors, dates and tags have at least 4.5:1 contrast", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectItemTextContrast(page, "default");
  });

  test("[CL-V05] Title links are underlined idle and hovered at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectLinksUnderlined(page, "default", { hovered: true });
  });

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through the three title links reading the pixels where each ring sits.
   * Expected: forced colors apply and every title link paints its focus ring
   * on all four sides.
   */
  test(
    "[CL-V06] Forced colors keep a focus ring on every title link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("default");
      await expectForcedColorsFocusPainted(page, "default");
    },
  );

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, read the
   * pixels under the three title links.
   * Expected: forced colors apply and every title link keeps an unbroken
   * underline.
   */
  test(
    "[CL-V07] Forced colors keep every title link underlined at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("default");
      await expectForcedColorsUnderlined(page, "default");
    },
  );
});

describe("fancy-date variant", () => {
  test("[CL-V01] Keyboard focus paints a ring on every title link at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectFocusPaintedOnEveryLink(page, "fancy-date");
  });

  test("[CL-V02] Focus rings on one-line titles have at least 3:1 contrast with their surroundings", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectFocusRingContrastOnEveryLink(page, "fancy-date", {
      wrapped: false,
    });
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through the title links, comparing
   * the viewport before and after each Tab that lands on a title wrapped
   * onto several lines.
   * Expected: the ring contrasts at least 3:1 with every prevalent color
   * beside it, the underline of the line above included.
   */
  test(
    "[CL-V02-wrapped] Focus rings on wrapped titles have at least 3:1 contrast with their surroundings",
    { tags: ["CL-WRAPPED-TITLE-FOCUS-CONTRAST"] },
    async ({ page, openCollection }) => {
      await openCollection("fancy-date");
      await expectFocusRingContrastOnEveryLink(page, "fancy-date", {
        wrapped: true,
      });
    },
  );

  test("[CL-V03] Title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectLinkTextContrast(page, "fancy-date");
  });

  test("[CL-V03-visited] Visited title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectVisitedLinkContrast(page, "fancy-date");
  });

  test("[CL-V04] Descriptions and calendar dates have at least 4.5:1 contrast", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectItemTextContrast(page, "fancy-date");
  });

  test("[CL-V05] Title links are underlined idle and hovered at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectLinksUnderlined(page, "fancy-date", { hovered: true });
  });

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through the three title links reading the pixels where each ring sits.
   * Expected: forced colors apply and every title link paints its focus ring
   * on all four sides.
   */
  test(
    "[CL-V06] Forced colors keep a focus ring on every title link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("fancy-date");
      await expectForcedColorsFocusPainted(page, "fancy-date");
    },
  );

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, read the
   * pixels under the three title links.
   * Expected: forced colors apply and every title link keeps an unbroken
   * underline.
   */
  test(
    "[CL-V07] Forced colors keep every title link underlined at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("fancy-date");
      await expectForcedColorsUnderlined(page, "fancy-date");
    },
  );
});

describe("media variant", () => {
  test("[CL-V01] Keyboard focus paints a ring on every title link at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectFocusPaintedOnEveryLink(page, "media");
  });

  test("[CL-V02] Focus rings on one-line titles have at least 3:1 contrast with their surroundings", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectFocusRingContrastOnEveryLink(page, "media", { wrapped: false });
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through the title links, comparing
   * the viewport before and after each Tab that lands on a title wrapped
   * onto several lines.
   * Expected: the ring contrasts at least 3:1 with every prevalent color
   * beside it, the underline of the line above included.
   */
  test(
    "[CL-V02-wrapped] Focus rings on wrapped titles have at least 3:1 contrast with their surroundings",
    { tags: ["CL-WRAPPED-TITLE-FOCUS-CONTRAST"] },
    async ({ page, openCollection }) => {
      await openCollection("media");
      await expectFocusRingContrastOnEveryLink(page, "media", {
        wrapped: true,
      });
    },
  );

  test("[CL-V03] Title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectLinkTextContrast(page, "media");
  });

  test("[CL-V03-visited] Visited title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectVisitedLinkContrast(page, "media");
  });

  test("[CL-V04] Descriptions, authors, dates and tags have at least 4.5:1 contrast", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectItemTextContrast(page, "media");
  });

  test("[CL-V05] Title links are underlined idle and hovered at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectLinksUnderlined(page, "media", { hovered: true });
  });

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through the three title links reading the pixels where each ring sits.
   * Expected: forced colors apply and every title link paints its focus ring
   * on all four sides.
   */
  test(
    "[CL-V06] Forced colors keep a focus ring on every title link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("media");
      await expectForcedColorsFocusPainted(page, "media");
    },
  );

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, read the
   * pixels under the three title links.
   * Expected: forced colors apply and every title link keeps an unbroken
   * underline.
   */
  test(
    "[CL-V07] Forced colors keep every title link underlined at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("media");
      await expectForcedColorsUnderlined(page, "media");
    },
  );
});

describe("only-headers variant", () => {
  test("[CL-V01] Keyboard focus paints a ring on every title link at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectFocusPaintedOnEveryLink(page, "only-headers");
  });

  test("[CL-V02] Focus rings on one-line titles have at least 3:1 contrast with their surroundings", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectFocusRingContrastOnEveryLink(page, "only-headers", {
      wrapped: false,
    });
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through the title links, comparing
   * the viewport before and after each Tab that lands on a title wrapped
   * onto several lines.
   * Expected: the ring contrasts at least 3:1 with every prevalent color
   * beside it, the underline of the line above included.
   */
  test(
    "[CL-V02-wrapped] Focus rings on wrapped titles have at least 3:1 contrast with their surroundings",
    { tags: ["CL-WRAPPED-TITLE-FOCUS-CONTRAST"] },
    async ({ page, openCollection }) => {
      await openCollection("only-headers");
      await expectFocusRingContrastOnEveryLink(page, "only-headers", {
        wrapped: true,
      });
    },
  );

  test("[CL-V03] Title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectLinkTextContrast(page, "only-headers");
  });

  test("[CL-V03-visited] Visited title link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectVisitedLinkContrast(page, "only-headers");
  });

  test("[CL-V04] Sources have at least 4.5:1 contrast", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectItemTextContrast(page, "only-headers");
  });

  test("[CL-V05] Title links are underlined idle and hovered at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectLinksUnderlined(page, "only-headers", { hovered: true });
  });

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through the five title links reading the pixels where each ring sits.
   * Expected: forced colors apply and every title link paints its focus ring
   * on all four sides.
   */
  test(
    "[CL-V06] Forced colors keep a focus ring on every title link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("only-headers");
      await expectForcedColorsFocusPainted(page, "only-headers");
    },
  );

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, read the
   * pixels under the five title links.
   * Expected: forced colors apply and every title link keeps an unbroken
   * underline.
   */
  test(
    "[CL-V07] Forced colors keep every title link underlined at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("only-headers");
      await expectForcedColorsUnderlined(page, "only-headers");
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the focus ring from the title links, then run the focus
   * paint check.
   * Expected: the check rejects the first title link's missing ring.
   */
  test("[CL-V01] A title link without a focus ring fails the focus paint check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page.addStyleTag({
      content: ".usa-collection__heading a:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow("Focused control must paint a focus ring");
  });

  /**
   * Scenario: make the title links' focus ring transparent, then run the
   * focus paint check.
   * Expected: the check rejects the ring, which paints nothing visible.
   */
  test("[CL-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await page.addStyleTag({
      content:
        ".usa-collection__heading a:focus { outline-color: transparent !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "only-headers"),
    ).rejects.toThrow("Focus ring must differ from its surroundings");
  });

  /**
   * Scenario: pull each description 12px up over its title with an opaque
   * background, then run the focus paint check.
   * Expected: the check rejects the covered bottom side of the first title
   * link's ring.
   */
  test("[CL-V01] A description covering its title's focus ring fails the focus paint check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page.addStyleTag({
      content:
        ".usa-collection__description { position: relative; background: white; margin-top: -12px; padding-top: 12px; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow(
      "The bottom side of the focus ring must be visible in screenshot pixels",
    );
  });

  /**
   * Scenario: color the title links' focus ring pale blue on the white page,
   * then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the page beside it.
   */
  test("[CL-V02] A pale focus ring on one-line titles fails the ring contrast check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await page.addStyleTag({
      content:
        ".usa-collection__heading a:focus { outline-color: rgb(217, 232, 246) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryLink(page, "only-headers", {
        wrapped: false,
      }),
    ).rejects.toThrow(/must contrast at least 3:1 with adjacent/);
  });

  /**
   * Scenario: color the title links' focus ring pale blue on the white page,
   * then run the ring contrast check on the wrapped titles.
   * Expected: the check rejects the ring's contrast with the page beside it.
   */
  test("[CL-V02-wrapped] A pale focus ring on wrapped titles fails the ring contrast check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await page.addStyleTag({
      content:
        ".usa-collection__heading a:focus { outline-color: rgb(217, 232, 246) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryLink(page, "only-headers", {
        wrapped: true,
      }),
    ).rejects.toThrow(/must contrast at least 3:1 with adjacent/);
  });

  /**
   * Scenario: color the hovered title links light gray, then run the text
   * contrast check.
   * Expected: the check rejects the hovered link text below 4.5:1.
   */
  test("[CL-V03] Pale hovered title text fails the text contrast check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await page.addStyleTag({
      content:
        ".usa-collection__heading a:hover { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectLinkTextContrast(page, "only-headers")).rejects.toThrow(
      /\(hovered\) must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: color visited title links light gray, then run the visited
   * text contrast check.
   * Expected: the check rejects the first title, visited, below 4.5:1.
   */
  test("[CL-V03-visited] A pale visited title link fails the visited text contrast check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page.addStyleTag({
      content:
        ".usa-collection__heading a:visited { color: rgb(169, 174, 177) !important; }",
    });
    await expect(expectVisitedLinkContrast(page, "default")).rejects.toThrow(
      /"Gears of Government President’s Award winners" \(visited\) must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: give the New tag the lighter accent-warm background behind its
   * white text, then run the item text contrast check.
   * Expected: the check rejects the New tag below 4.5:1.
   */
  test("[CL-V04] A New tag on a light orange background fails the item text contrast check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page.addStyleTag({
      content:
        ".usa-collection__meta-item.usa-tag--new { background-color: rgb(250, 148, 65) !important; }",
    });
    await expect(expectItemTextContrast(page, "default")).rejects.toThrow(
      /"NEW" must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: give the calendar month a light blue background behind its
   * white text, then run the item text contrast check.
   * Expected: the check rejects the month below 4.5:1.
   */
  test("[CL-V04] A month on a light blue background fails the item text contrast check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await page.addStyleTag({
      content:
        ".usa-collection__calendar-date-month { background-color: rgb(115, 179, 231) !important; }",
    });
    await expect(expectItemTextContrast(page, "fancy-date")).rejects.toThrow(
      /"SEP" must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: remove the underline from hovered title links, then run the
   * underline check.
   * Expected: the check rejects the first hovered title link.
   */
  test("[CL-V05] A title link that drops its underline on hover fails the underline check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await page.addStyleTag({
      content:
        ".usa-collection__heading a:hover { text-decoration: none !important; }",
    });
    await expect(
      expectLinksUnderlined(page, "only-headers", { hovered: true }),
    ).rejects.toThrow(
      'Hovered title link "The eight principles of mobile-friendliness" must paint an underline across its label',
    );
  });

  /**
   * Scenario: with forced colors emulated, remove the focus ring from the
   * title links, then run the forced-colors focus check.
   * Expected: the check rejects the missing focus ring.
   */
  test(
    "[CL-V06] A missing focus ring fails the forced-colors focus check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("only-headers");
      await page.addStyleTag({
        content:
          ".usa-collection__heading a:focus { outline: none !important; }",
      });
      await expect(
        expectForcedColorsFocusPainted(page, "only-headers"),
      ).rejects.toThrow("Focused control must paint a focus ring");
    },
  );

  /**
   * Scenario: with forced colors emulated, remove the underline from the
   * title links, then run the forced-colors underline check.
   * Expected: the check rejects the first title link.
   */
  test(
    "[CL-V07] A title link without an underline fails the forced-colors underline check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openCollection }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openCollection("only-headers");
      await page.addStyleTag({
        content:
          ".usa-collection__heading a { text-decoration: none !important; }",
      });
      await expect(
        expectForcedColorsUnderlined(page, "only-headers"),
      ).rejects.toThrow(
        'Title link "The eight principles of mobile-friendliness" must paint an underline across its label',
      );
    },
  );
});
