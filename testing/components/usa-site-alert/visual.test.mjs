import { describe } from "vitest";
import { test, expect } from "#components/usa-site-alert/browser.mjs";
import {
  expectFocusRingContrastThroughLinks,
  expectTextContrast,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { atEachViewport } from "#support/rows.mjs";
import {
  alertBody,
  alerts,
  links,
  textBlocks,
  viewports,
} from "#components/usa-site-alert/site-alert.mjs";
import {
  expectFocusPaintedOnEveryLink,
  expectIconPainted,
} from "#components/usa-site-alert/paint.mjs";

/**
 * Scenario: at 1280px and at 320px, Tab through every link, sampling the
 * pixels just inside and just outside the focus ring around each line the
 * link fills.
 * Expected: the ring contrasts at least 3:1 with both.
 */
async function expectFocusRingContrastOnEveryLink(page, variant) {
  await expectFocusRingContrastThroughLinks(
    page,
    alerts[variant].links,
    viewports,
    {
      walk: { name: "site-alert", selector: links },
      ring: async () => ({ eachLine: true }),
    },
  );
}

/**
 * Scenario: read the heading, the message and every link idle, then hover
 * each link in turn.
 * Expected: all of the text is at least 4.5:1 against the alert's fill, and
 * each link stays so while hovered.
 */
async function expectMessageTextContrast(page, variant) {
  const blocks = await page.locator(textBlocks).all();
  expect(blocks.length, "Blocks of text").toBe(alerts[variant].blocks.length);
  for (const block of blocks) await expectTextContrast(block);
  const all = await page.locator(links).all();
  expect(all.length, "Links").toBe(alerts[variant].links.length);
  for (const link of all) await expectTextContrast(link);
  for (const link of all) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
}

/**
 * Scenario: at 1280px, where no link wraps, screenshot each link idle and
 * then hovered.
 * Expected: each paints an underline across its label in both states, so a
 * link differs from the text around it by more than color.
 */
async function expectLinksUnderlined(page, variant) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const all = await page.locator(links).all();
  expect(all.length, "Links").toBe(alerts[variant].links.length);
  for (const [index, link] of all.entries()) {
    const label = alerts[variant].links[index];
    await page.mouse.move(0, 0);
    await expectUnderlinePainted(page, link, `"${label}" idle`);
    await link.hover();
    await expectUnderlinePainted(page, link, `"${label}" hovered`);
  }
  await page.mouse.move(0, 0);
}

/**
 * Scenario: at 1280px and at 320px, hide the status icon and compare the
 * pixels.
 * Expected: the icon is painted and contrasts at least 3:1 with the alert's
 * fill behind it. Each failure starts with its viewport width.
 */
const expectIconContrast = (page) =>
  atEachViewport(page, viewports, () => expectIconPainted(page));

/**
 * Scenario: with forced colors emulated, hide the status icon and compare
 * the pixels.
 * Expected: forced colors apply, and the icon is still painted at least 3:1
 * against the alert behind it.
 */
async function expectForcedColorsIconVisible(page) {
  await expectForcedColorsApplied(page);
  await expectIconPainted(page);
}

/**
 * Scenario: with forced colors emulated, at 1280px and at 320px, Tab through
 * every link comparing screenshots before and after each Tab.
 * Expected: forced colors apply, and every link paints its focus ring color
 * on all four sides of each line it fills.
 */
async function expectForcedColorsFocusPainted(page, variant) {
  await expectForcedColorsApplied(page);
  await expectFocusPaintedOnEveryLink(page, variant);
}

describe("default variant", () => {
  test("[SA-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectFocusPaintedOnEveryLink(page, "default");
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through every link and sample the
   * colors on both sides of each focus ring.
   * Expected: each ring has at least 3:1 contrast with the light gray fill
   * of the site alert around and under the link.
   */
  test(
    "[SA-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SA-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("default");
      await expectFocusRingContrastOnEveryLink(page, "default");
    },
  );

  test("[SA-V03] Heading, message and link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectMessageTextContrast(page, "default");
  });

  test("[SA-V04] Links are underlined idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectLinksUnderlined(page, "default");
  });

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through every link comparing screenshots before and after each Tab.
   * Expected: forced colors apply and every link paints its focus ring color
   * on all four sides.
   */
  test(
    "[SA-V07] Forced colors keep a focus ring on every link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("default");
      await expectForcedColorsFocusPainted(page, "default");
    },
  );
});

describe("info variant", () => {
  test("[SA-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectFocusPaintedOnEveryLink(page, "info");
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through every link and sample the
   * colors on both sides of each focus ring.
   * Expected: each ring has at least 3:1 contrast with the light blue fill
   * of the site alert around and under the link.
   */
  test(
    "[SA-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SA-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("info");
      await expectFocusRingContrastOnEveryLink(page, "info");
    },
  );

  test("[SA-V03] Heading, message and link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectMessageTextContrast(page, "info");
  });

  test("[SA-V04] Links are underlined idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectLinksUnderlined(page, "info");
  });

  test("[SA-V05] The status icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectIconContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, hide the info icon and compare the
   * pixels.
   * Expected: forced colors apply and the icon stays painted with at least
   * 3:1 contrast against the alert behind it.
   */
  test(
    "[SA-V06] Forced colors keep the status icon visible",
    { tags: ["SA-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("info");
      await expectForcedColorsIconVisible(page);
    },
  );
});

describe("emergency variant", () => {
  test("[SA-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectFocusPaintedOnEveryLink(page, "emergency");
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through every link and sample the
   * colors on both sides of each focus ring.
   * Expected: each ring has at least 3:1 contrast with the dark orange fill
   * of the site alert around and under the link.
   */
  test(
    "[SA-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SA-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency");
      await expectFocusRingContrastOnEveryLink(page, "emergency");
    },
  );

  test("[SA-V03] Heading, message and link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectMessageTextContrast(page, "emergency");
  });

  test("[SA-V04] Links are underlined idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectLinksUnderlined(page, "emergency");
  });

  test("[SA-V05] The status icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectIconContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, hide the emergency icon and compare
   * the pixels.
   * Expected: forced colors apply and the icon stays painted with at least
   * 3:1 contrast against the alert behind it.
   */
  test(
    "[SA-V06] Forced colors keep the status icon visible",
    { tags: ["SA-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("emergency");
      await expectForcedColorsIconVisible(page);
    },
  );
});

describe("emergency-list variant", () => {
  test("[SA-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectFocusPaintedOnEveryLink(page, "emergency-list");
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through every link and sample the
   * colors on both sides of each focus ring.
   * Expected: each ring has at least 3:1 contrast with the dark orange fill
   * of the site alert around and under the link.
   */
  test(
    "[SA-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SA-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-list");
      await expectFocusRingContrastOnEveryLink(page, "emergency-list");
    },
  );

  test("[SA-V03] Heading, message and link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectMessageTextContrast(page, "emergency-list");
  });

  test("[SA-V04] Links are underlined idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectLinksUnderlined(page, "emergency-list");
  });

  test("[SA-V05] The status icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectIconContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, hide the emergency icon and compare
   * the pixels.
   * Expected: forced colors apply and the icon stays painted with at least
   * 3:1 contrast against the alert behind it.
   */
  test(
    "[SA-V06] Forced colors keep the status icon visible",
    { tags: ["SA-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("emergency-list");
      await expectForcedColorsIconVisible(page);
    },
  );

  /**
   * Scenario: with forced colors emulated, at 1280px and at 320px, Tab
   * through every link comparing screenshots before and after each Tab.
   * Expected: forced colors apply and every link paints its focus ring color
   * on all four sides.
   */
  test(
    "[SA-V07] Forced colors keep a focus ring on every link at 1280px and 320px",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("emergency-list");
      await expectForcedColorsFocusPainted(page, "emergency-list");
    },
  );
});

describe("emergency-no-header variant", () => {
  test("[SA-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectFocusPaintedOnEveryLink(page, "emergency-no-header");
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through every link and sample the
   * colors on both sides of each focus ring.
   * Expected: each ring has at least 3:1 contrast with the dark orange fill
   * of the site alert around and under the link.
   */
  test(
    "[SA-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SA-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-no-header");
      await expectFocusRingContrastOnEveryLink(page, "emergency-no-header");
    },
  );

  test("[SA-V03] Heading, message and link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectMessageTextContrast(page, "emergency-no-header");
  });

  test("[SA-V04] Links are underlined idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectLinksUnderlined(page, "emergency-no-header");
  });

  test("[SA-V05] The status icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectIconContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, hide the emergency icon and compare
   * the pixels.
   * Expected: forced colors apply and the icon stays painted with at least
   * 3:1 contrast against the alert behind it.
   */
  test(
    "[SA-V06] Forced colors keep the status icon visible",
    { tags: ["SA-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("emergency-no-header");
      await expectForcedColorsIconVisible(page);
    },
  );
});

describe("emergency-no-icon variant", () => {
  test("[SA-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectFocusPaintedOnEveryLink(page, "emergency-no-icon");
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through every link and sample the
   * colors on both sides of each focus ring.
   * Expected: each ring has at least 3:1 contrast with the dark orange fill
   * of the site alert around and under the link.
   */
  test(
    "[SA-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SA-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-no-icon");
      await expectFocusRingContrastOnEveryLink(page, "emergency-no-icon");
    },
  );

  test("[SA-V03] Heading, message and link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectMessageTextContrast(page, "emergency-no-icon");
  });

  test("[SA-V04] Links are underlined idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectLinksUnderlined(page, "emergency-no-icon");
  });
});

describe("emergency-slim variant", () => {
  test("[SA-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectFocusPaintedOnEveryLink(page, "emergency-slim");
  });

  /**
   * Scenario: at 1280px and at 320px, Tab through every link and sample the
   * colors on both sides of each focus ring.
   * Expected: each ring has at least 3:1 contrast with the dark orange fill
   * of the site alert around and under the link.
   */
  test(
    "[SA-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["SA-LINK-FOCUS-CONTRAST"] },
    async ({ page, openSiteAlert }) => {
      await openSiteAlert("emergency-slim");
      await expectFocusRingContrastOnEveryLink(page, "emergency-slim");
    },
  );

  test("[SA-V03] Heading, message and link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectMessageTextContrast(page, "emergency-slim");
  });

  test("[SA-V04] Links are underlined idle and hovered", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectLinksUnderlined(page, "emergency-slim");
  });

  test("[SA-V05] The status icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectIconContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, hide the emergency icon and compare
   * the pixels.
   * Expected: forced colors apply and the icon stays painted with at least
   * 3:1 contrast against the alert behind it.
   */
  test(
    "[SA-V06] Forced colors keep the status icon visible",
    { tags: ["SA-ICON-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("emergency-slim");
      await expectForcedColorsIconVisible(page);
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
   * Scenario: remove the focus ring from the second link, then run the focus
   * paint check on the emergency list.
   * Expected: the check rejects the second link's missing ring.
   */
  test("[SA-V01] A link without a focus ring fails the focus paint check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page.addStyleTag({
      content:
        ".usa-site-alert li:nth-child(2) a:focus { outline: none !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "emergency-list"),
    ).rejects.toThrow(/Outline style on a "and another link"/);
  });

  /**
   * Scenario: make the link's focus ring transparent, then run the focus
   * paint check.
   * Expected: the check rejects the link because focus paints no visible
   * pixels.
   */
  test("[SA-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await page.addStyleTag({
      content:
        ".usa-site-alert a:focus { outline-color: transparent !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow(/Keyboard focus must paint visible pixels/);
  });

  /**
   * Scenario: color the link focus ring a light gray close to the alert's
   * fill, then run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test("[SA-V02] A focus ring near the alert's fill color fails the ring contrast check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await page.addStyleTag({
      content:
        ".usa-site-alert a:focus { outline-color: rgb(230, 230, 230) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryLink(page, "default"),
    ).rejects.toThrow(/Focus ring contrast with the color/);
  });

  /**
   * Scenario: color the list item text orange on the dark orange fill, then
   * run the text contrast check.
   * Expected: the check rejects the text below 4.5:1.
   */
  test("[SA-V03] Orange message text on the emergency fill fails the text contrast check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page.addStyleTag({
      content: ".usa-site-alert li { color: rgb(240, 120, 60) !important; }",
    });
    await expect(
      expectMessageTextContrast(page, "emergency-list"),
    ).rejects.toThrow(/must contrast at least 4\.5:1 with its background/);
  });

  /**
   * Scenario: color the link text pale blue only while hovered, then run the
   * text contrast check.
   * Expected: the check rejects the hovered link.
   */
  test("[SA-V03] A pale hovered link fails the text contrast check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await page.addStyleTag({
      content:
        ".usa-site-alert a:hover { color: rgb(115, 179, 231) !important; }",
    });
    await expect(expectMessageTextContrast(page, "info")).rejects.toThrow(
      /\(hovered\) must contrast at least 4\.5:1/,
    );
  });

  /**
   * Scenario: remove the underline from links while hovered, then run the
   * underline check.
   * Expected: the check rejects the hovered link without an underline.
   */
  test("[SA-V04] A link without an underline while hovered fails the underline check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await page.addStyleTag({
      content: ".usa-site-alert a:hover { text-decoration: none !important; }",
    });
    await expect(expectLinksUnderlined(page, "emergency")).rejects.toThrow(
      '"a link" hovered must paint an underline across its label',
    );
  });

  /**
   * Scenario: color the info icon a light blue close to the alert's fill,
   * then run the icon contrast check.
   * Expected: the check rejects the icon's contrast with the fill.
   */
  test("[SA-V05] An icon near the alert's fill color fails the icon contrast check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await page.addStyleTag({
      content: `${alertBody}::before { background-color: rgb(210, 236, 240) !important; }`,
    });
    await expect(expectIconContrast(page)).rejects.toThrow(
      /Status icon contrast/,
    );
  });

  /**
   * Scenario: with forced colors emulated, hide the emergency icon, then run
   * the forced-colors icon check.
   * Expected: the check rejects the icon for painting nothing.
   */
  test(
    "[SA-V06] A hidden icon fails the forced-colors icon check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("emergency");
      await page.addStyleTag({
        content: `${alertBody}::before { display: none !important; }`,
      });
      await expect(expectForcedColorsIconVisible(page)).rejects.toThrow(
        "Status icon must be painted",
      );
    },
  );

  /**
   * Scenario: with forced colors emulated, remove the focus ring from the
   * links, then run the forced-colors focus paint check.
   * Expected: the check rejects the first link's missing ring.
   */
  test(
    "[SA-V07] A link without a focus ring fails the forced-colors focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("default");
      await page.addStyleTag({
        content: ".usa-site-alert a:focus { outline: none !important; }",
      });
      await expect(
        expectForcedColorsFocusPainted(page, "default"),
      ).rejects.toThrow(/Outline style on a "a link"/);
    },
  );
});

/**
 * Positive controls change one detail toward the desired behavior and prove
 * the named check accepts it, so its rejection of the shipped styles is not a
 * measuring fault.
 * Scenario: a story with one detail fixed, as each control describes.
 * Expected: the named check passes.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: color the link focus ring white on the dark orange fill of the
   * emergency list, then run the ring contrast check at 1280px and at 320px,
   * where the second link wraps.
   * Expected: the check accepts every ring, at more than 3:1 on both sides.
   */
  test("[SA-V02] A white focus ring on the dark orange fill passes the ring contrast check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page.addStyleTag({
      content:
        ".usa-site-alert a:focus { outline-color: rgb(255, 255, 255) !important; }",
    });
    await expectFocusRingContrastOnEveryLink(page, "emergency-list");
  });

  /**
   * Scenario: with forced colors emulated, paint the emergency icon in the
   * CanvasText system color, then run the forced-colors icon check.
   * Expected: the check accepts the icon, so it can pass once the icon keeps
   * a system color in forced colors.
   */
  test(
    "[SA-V06] A CanvasText icon passes the forced-colors icon check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openSiteAlert }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSiteAlert("emergency");
      await page.addStyleTag({
        content: `${alertBody}::before { background-color: CanvasText !important; }`,
      });
      await expectForcedColorsIconVisible(page);
    },
  );
});
