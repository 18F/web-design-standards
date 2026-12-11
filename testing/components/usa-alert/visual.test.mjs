import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { expectFocusRingContrastThroughLinks } from "#support/color.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  alertLinks,
  alerts,
  exampleLinks,
} from "#components/usa-alert/alerts.mjs";
import {
  expectAlertTextContrast,
  expectFocusPaintedOnEveryLink,
  expectHoveredLinkContrast,
  expectIconContrast,
  expectLinkUnderlined,
  viewports,
} from "#components/usa-alert/assertions.mjs";

/**
 * Scenario: at 1280px and at 320px, Tab through every link, sampling the
 * pixels just inside and just outside each focus ring, on each line of a
 * link wrapped over several lines.
 * Expected: the ring contrasts at least 3:1 with both.
 */
async function expectFocusRingContrastOnEveryLink(page, variant) {
  await expectFocusRingContrastThroughLinks(
    page,
    alerts[variant].links,
    viewports,
    {
      walk: { name: "alert", selector: exampleLinks },
      ring: async () => ({ eachLine: true }),
    },
  );
}

// Narrows the alert's text so its link wraps over two lines at every width.
const wrapLink = ".usa-alert__text { width: 7em !important; }";

/**
 * Scenario: read the alert's text with the pointer away, then hover its
 * link.
 * Expected: the heading has at least 3:1 contrast, the text, list and link
 * at least 4.5:1, and the hovered link at least 4.5:1.
 */
async function expectTextContrastIdleAndHovered(page, variant) {
  await expectAlertTextContrast(page, variant);
  await expectHoveredLinkContrast(page);
}

describe("default variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectFocusPaintedOnEveryLink(page, "default");
  });

  /**
   * The ring measures 2.81:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the gray alert background
   * #f0f0f0 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("default");
      await expectFocusRingContrastOnEveryLink(page, "default");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectTextContrastIdleAndHovered(page, "default");
  });

  test("[AL-V04] The alert's link is underlined idle and hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectLinkUnderlined(page);
  });
});

describe("emergency variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectFocusPaintedOnEveryLink(page, "emergency");
  });

  /**
   * The ring measures 2.13:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the dark orange emergency
   * background #9c3d10 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("emergency");
      await expectFocusRingContrastOnEveryLink(page, "emergency");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectTextContrastIdleAndHovered(page, "emergency");
  });

  test("[AL-V04] The alert's link is underlined idle and hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectLinkUnderlined(page);
  });

  test("[AL-V05] The type icon has at least 3:1 contrast with the alert background", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectIconContrast(page, "emergency");
  });
});

describe("error variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectFocusPaintedOnEveryLink(page, "error");
  });

  /**
   * The ring measures 2.57:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the pale red error
   * background #f4e3db around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("error");
      await expectFocusRingContrastOnEveryLink(page, "error");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectTextContrastIdleAndHovered(page, "error");
  });

  test("[AL-V04] The alert's link is underlined idle and hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectLinkUnderlined(page);
  });

  test("[AL-V05] The type icon has at least 3:1 contrast with the alert background", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectIconContrast(page, "error");
  });
});

describe("info variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectFocusPaintedOnEveryLink(page, "info");
  });

  /**
   * The ring measures 2.88:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the pale cyan info
   * background #e7f6f8 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("info");
      await expectFocusRingContrastOnEveryLink(page, "info");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectTextContrastIdleAndHovered(page, "info");
  });

  test("[AL-V04] The alert's link is underlined idle and hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectLinkUnderlined(page);
  });

  test("[AL-V05] The type icon has at least 3:1 contrast with the alert background", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectIconContrast(page, "info");
  });
});

describe("no-header variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectFocusPaintedOnEveryLink(page, "no-header");
  });

  /**
   * The ring measures 2.88:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the pale cyan info
   * background #e7f6f8 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("no-header");
      await expectFocusRingContrastOnEveryLink(page, "no-header");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectTextContrastIdleAndHovered(page, "no-header");
  });

  test("[AL-V05] The type icon has at least 3:1 contrast with the alert background", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectIconContrast(page, "no-header");
  });
});

describe("no-icon variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectFocusPaintedOnEveryLink(page, "no-icon");
  });

  /**
   * The ring measures 2.88:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the pale cyan info
   * background #e7f6f8 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("no-icon");
      await expectFocusRingContrastOnEveryLink(page, "no-icon");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectTextContrastIdleAndHovered(page, "no-icon");
  });
});

describe("slim variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectFocusPaintedOnEveryLink(page, "slim");
  });

  /**
   * The ring measures 2.88:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the pale cyan info
   * background #e7f6f8 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("slim");
      await expectFocusRingContrastOnEveryLink(page, "slim");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectTextContrastIdleAndHovered(page, "slim");
  });

  test("[AL-V05] The type icon has at least 3:1 contrast with the alert background", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectIconContrast(page, "slim");
  });
});

describe("success variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectFocusPaintedOnEveryLink(page, "success");
  });

  /**
   * The ring measures 2.83:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the pale green success
   * background #ecf3ec around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("success");
      await expectFocusRingContrastOnEveryLink(page, "success");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectTextContrastIdleAndHovered(page, "success");
  });

  test("[AL-V04] The alert's link is underlined idle and hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectLinkUnderlined(page);
  });

  test("[AL-V05] The type icon has at least 3:1 contrast with the alert background", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectIconContrast(page, "success");
  });
});

describe("warning variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectFocusPaintedOnEveryLink(page, "warning");
  });

  /**
   * The ring measures 2.86:1.
   * Scenario: at 1280px and at 320px, Tab to the alert's link and sample the
   * pixels around the 4px #2491ff focus ring.
   * Expected: the ring contrasts at least 3:1 with the pale yellow warning
   * background #faf3d1 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("warning");
      await expectFocusRingContrastOnEveryLink(page, "warning");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectTextContrastIdleAndHovered(page, "warning");
  });

  test("[AL-V04] The alert's link is underlined idle and hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectLinkUnderlined(page);
  });

  test("[AL-V05] The type icon has at least 3:1 contrast with the alert background", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectIconContrast(page, "warning");
  });
});

describe("test variant", () => {
  test("[AL-V01] Keyboard focus paints a ring on every link at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectFocusPaintedOnEveryLink(page, "test");
  });

  /**
   * The ring measures 2.81:1.
   * Scenario: at 1280px and at 320px, Tab to the issue link on the white page
   * and then the alert's link and sample the pixels around the 4px #2491ff
   * focus ring.
   * Expected: the ring contrasts at least 3:1 with the gray alert background
   * #f0f0f0 around the alert's link.
   */
  test(
    "[AL-V02] Focus rings have at least 3:1 contrast with their surroundings",
    { tags: ["AL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openAlert }) => {
      await openAlert("test");
      await expectFocusRingContrastOnEveryLink(page, "test");
    },
  );

  test("[AL-V03] Text has at least 4.5:1 contrast, or 3:1 for the large heading, and links stay readable hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectTextContrastIdleAndHovered(page, "test");
  });

  test("[AL-V04] The alert's link is underlined idle and hovered", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectLinkUnderlined(page);
  });
});

/**
 * Positive controls repair one detail and prove the named check accepts it.
 * Scenario: a story with one detail repaired, as each control describes.
 * Expected: the named check passes.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: narrow the error alert's text to 7em so its link wraps over
   * two lines at every width, then run the focus paint check.
   * Expected: the check accepts the ring, which every browser paints around
   * both lines, whether as one shape or as one rectangle per line.
   */
  test("[AL-V01] A link wrapped over two lines passes the focus paint check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({ content: wrapLink });
    expect(
      await page
        .locator(alertLinks)
        .evaluate((link) => link.getClientRects().length),
      "Lines the wrapped link spans",
    ).toBe(2);
    await expectFocusPaintedOnEveryLink(page, "error");
  });

  /**
   * Scenario: color the error alert's focus ring dark blue, #1a4480, then
   * run the ring contrast check.
   * Expected: the check accepts the ring, which contrasts more than 3:1 with
   * the pale red alert background, so the check can pass on an alert.
   */
  test("[AL-V02] A dark blue focus ring on the error alert passes the ring contrast check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content:
        ".usa-alert a:focus { outline-color: rgb(26, 68, 128) !important; }",
    });
    await expectFocusRingContrastOnEveryLink(page, "error");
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
   * Scenario: remove the focus ring from the error alert's link, then run
   * the focus paint check.
   * Expected: the check rejects the link's missing ring.
   */
  test("[AL-V01] An alert link without a focus ring fails the focus paint check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content: ".usa-alert a:focus { outline: none !important; }",
    });
    await expect(expectFocusPaintedOnEveryLink(page, "error")).rejects.toThrow(
      /Outline style on a "consectetur adipiscing"/,
    );
  });

  /**
   * Scenario: at 320px, wrap the error alert's link over two lines and lay a
   * patch of the alert's background over its second line and the ring
   * around it, so focus shows no ring there, then run the focus paint check
   * at 320px.
   * Expected: the check accepts the first line and rejects the second line's
   * left end.
   */
  test("[AL-V01] A wrapped link with no ring on its second line fails the focus paint check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.setViewportSize(narrowViewport);
    await page.addStyleTag({ content: wrapLink });
    await page.locator(alertLinks).evaluate((link) => {
      const line = link.getClientRects()[1];
      const patch = document.createElement("div");
      patch.style.cssText = `position: absolute; z-index: 1; left: ${window.scrollX + line.left - 6}px; top: ${window.scrollY + line.top - 6}px; width: ${line.width + 12}px; height: ${line.height + 12}px; background: ${getComputedStyle(link.closest(".usa-alert")).backgroundColor};`;
      document.body.append(patch);
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "error", [narrowViewport]),
    ).rejects.toThrow(
      /Line 2 of "consectetur adipiscing" must show the focus ring at its left end/,
    );
  });

  /**
   * Scenario: make the default alert's focus ring transparent, then run the
   * focus paint check.
   * Expected: the check rejects the link because focus paints no visible
   * pixels.
   */
  test("[AL-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await page.addStyleTag({
      content: ".usa-alert a:focus { outline-color: transparent !important; }",
    });
    await expect(
      expectFocusPaintedOnEveryLink(page, "default"),
    ).rejects.toThrow(/Keyboard focus must paint visible pixels/);
  });

  /**
   * Scenario: on the Test page, color the issue link's focus ring pale blue
   * on the white page, where the shipped ring passes, then run the ring
   * contrast check.
   * Expected: the check rejects the issue link's ring, before it reaches the
   * alert.
   */
  test("[AL-V02] A pale focus ring on the white page fails the ring contrast check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await page.addStyleTag({
      content:
        "#alert-example > p a:focus { outline-color: rgb(217, 232, 246) !important; }",
    });
    await expect(
      expectFocusRingContrastOnEveryLink(page, "test"),
    ).rejects.toThrow(/Focus ring contrast with the color \w+ a "#3569"/);
  });

  /**
   * Scenario: color the error alert's text light gray, then run the text
   * contrast check.
   * Expected: the check rejects the text below 4.5:1.
   */
  test("[AL-V03] Pale alert text fails the text contrast check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content: ".usa-alert__text { color: rgb(169, 174, 177) !important; }",
    });
    await expect(
      expectTextContrastIdleAndHovered(page, "error"),
    ).rejects.toThrow(/must contrast at least 4\.5:1 with its background/);
  });

  /**
   * Scenario: color the info alert's link pale blue only while hovered, then
   * run the text contrast check.
   * Expected: the check accepts the idle link and rejects the hovered one.
   */
  test("[AL-V03] A pale hovered link fails the text contrast check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await page.addStyleTag({
      content: ".usa-alert a:hover { color: rgb(115, 179, 231) !important; }",
    });
    await expect(
      expectTextContrastIdleAndHovered(page, "info"),
    ).rejects.toThrow(/\(hovered\) must contrast at least 4\.5:1/);
  });

  /**
   * Scenario: remove the underline from the warning alert's link while it is
   * hovered, then run the underline check.
   * Expected: the check accepts the idle link and rejects the hovered one.
   */
  test("[AL-V04] A link that loses its underline on hover fails the underline check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await page.addStyleTag({
      content: ".usa-alert a:hover { text-decoration: none !important; }",
    });
    await expect(expectLinkUnderlined(page)).rejects.toThrow(
      '"consectetur adipiscing" (hovered) must paint an underline across its label',
    );
  });

  /**
   * Scenario: color the success alert's icon light gray, then run the icon
   * contrast check.
   * Expected: the check rejects the icon's contrast with the pale green
   * background.
   */
  test("[AL-V05] A pale icon fails the icon contrast check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await page.addStyleTag({
      content:
        ".usa-alert__body::before { background-color: rgb(200, 204, 206) !important; }",
    });
    await expect(expectIconContrast(page, "success")).rejects.toThrow(
      /The success icon contrast/,
    );
  });
});
