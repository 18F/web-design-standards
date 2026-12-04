import { describe } from "vitest";
import { test, expect } from "#components/usa-in-page-navigation/browser.mjs";
import {
  expectEachTextContrast,
  expectPaintContrast,
  expectTextContrast,
  expectVisitedTextContrast,
  paintRemovedBy,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { settleScroll } from "#support/isolation.mjs";
import {
  currentLink,
  expectCurrentLink,
  linkLabels,
  navLinks,
  sectionFor,
  titleHeading,
} from "#components/usa-in-page-navigation/navigation.mjs";
import {
  expectForcedColorsCurrentVisible,
  expectNavigationFocusPainted,
  expectNavigationRingContrast,
} from "#components/usa-in-page-navigation/paint.mjs";

const hideCurrentBar =
  ".usa-in-page-nav__link.usa-current::after { display: none !important; }";

const hideBarOnItem = (index) =>
  `.usa-in-page-nav__item:nth-child(${index + 1}) > .usa-in-page-nav__link::after { display: none !important; }`;

/**
 * Scenario: the title, each link idle and hovered, and the current link.
 * Expected: all text is at least 4.5:1 against its background.
 */
async function expectTextContrastInEachState(page, variant) {
  await expectTextContrast(titleHeading(page));
  await expectEachTextContrast(navLinks(page), {
    minimumCount: linkLabels[variant].length,
  });
  for (const link of await navLinks(page).all()) {
    await link.hover();
    await expectTextContrast(link, { state: "hovered" });
  }
  await page.mouse.move(0, 0);
  await expect.poll(() => currentLink(page).count()).toBe(1);
  await expectTextContrast(currentLink(page), { state: "current" });
}

/**
 * Scenario: once the script marks a current link, point every link at the
 * test page itself, show it visited and read its painted text idle, then
 * hovered.
 * Expected: each paints the color its :visited rules declare, at least 4.5:1
 * against its background, the current link included.
 */
async function expectVisitedLinkContrast(page, variant) {
  // The script's observer finds the current link by its href, so it must
  // have marked one before the links point at the page itself, and it must
  // not have cleared the mark while they did.
  await expect.poll(() => currentLink(page).count()).toBe(1);
  await expectVisitedTextContrast(page, navLinks(page), {
    minimumCount: linkLabels[variant].length,
  });
  expect(
    await currentLink(page).count(),
    "Current links after the visited links were measured",
  ).toBe(1);
}

// Each link other than the current one, with the CSS that hides only that
// link's bar, so a neighbor's bar in the screenshot margin does not count.
async function otherLinks(page) {
  const links = [];
  for (const [index, link] of (await navLinks(page).all()).entries())
    if (!(await link.evaluate((element) => element.matches(".usa-current"))))
      links.push({ link, hideBar: hideBarOnItem(index) });
  expect(links.length, "Links besides the current one").toBeGreaterThan(0);
  return links;
}

// Scrolls the page until link `index`'s section is at the top, as a reader
// scrolling by hand would, so no jump adds the section to the history that
// :visited reads for the rest of the file.
async function scrollToSection(page, index) {
  await (
    await sectionFor(navLinks(page).nth(index))
  ).evaluate((heading) =>
    heading.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  await settleScroll(page);
}

/**
 * Scenario: compare the current link with the others, after load and after
 * scrolling moves the current state to the fourth link.
 * Expected: the current link carries a bar the others lack, so its state
 * does not depend on text color alone.
 */
async function expectCurrentNotColorOnly(page) {
  for (const index of [0, 3]) {
    if (index) await scrollToSection(page, index);
    await expectCurrentLink(page, linkLabels.default[index]);
    await page.mouse.move(0, 0);
    const bar = await paintRemovedBy(page, currentLink(page), hideCurrentBar);
    expect(bar.count, "The current link's bar must be painted").toBeGreaterThan(
      20,
    );
    for (const { link, hideBar } of await otherLinks(page))
      expect(
        (await paintRemovedBy(page, link, hideBar)).count,
        `"${await link.innerText()}" must not show the current bar`,
      ).toBe(0);
  }
}

/**
 * Scenario: remove the current link's bar and compare the pixels.
 * Expected: the bar contrasts at least 3:1 with what it sits on.
 */
async function expectCurrentBarContrast(page) {
  await expectCurrentLink(page, linkLabels.default[0]);
  await expectPaintContrast(
    page,
    currentLink(page),
    hideCurrentBar,
    "Current bar",
  );
}

describe("default variant", () => {
  test("[IP-V01] Keyboard focus paints a ring on the title and each link", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectNavigationFocusPainted(page, "default");
  });

  test("[IP-V02] Focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectNavigationRingContrast(page, "default");
  });

  test("[IP-V03] Navigation text has at least 4.5:1 contrast in every state", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectTextContrastInEachState(page, "default");
  });

  test("[IP-V03-visited] Visited link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectVisitedLinkContrast(page, "default");
  });

  test("[IP-V04] The current link does not rely on color alone", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectCurrentNotColorOnly(page);
  });

  test("[IP-V05] The current bar has at least 3:1 contrast with its background", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await expectCurrentBarContrast(page);
  });

  /**
   * Scenario: with forced colors emulated, Tab through the title and every
   * link, comparing screenshots before and after each Tab.
   * Expected: each paints its focus ring color on all four sides.
   */
  test(
    "[IP-V06] Forced colors keep focus rings on the title and each link",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openInPageNavigation }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openInPageNavigation();
      await expectForcedColorsApplied(page);
      await expectNavigationFocusPainted(page, "default");
    },
  );

  /**
   * Scenario: with forced colors emulated, compare the current link's item
   * with and without its current state.
   * Expected: the current state paints something that contrasts at least
   * 3:1 with the system colors, so the current link stays apart from the
   * others.
   */
  test(
    "[IP-V07] Forced colors keep the current link apart from the others",
    { tags: ["IP-CURRENT-BAR-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openInPageNavigation }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openInPageNavigation();
      await expectForcedColorsCurrentVisible(page);
    },
  );
});

describe("custom header selector variant", () => {
  test("[IP-V01] Keyboard focus paints a ring on the title and each link", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectNavigationFocusPainted(page, "custom-header-selector");
  });

  test("[IP-V03] Navigation text has at least 4.5:1 contrast in every state", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectTextContrastInEachState(page, "custom-header-selector");
  });

  test("[IP-V03-visited] Visited link text has at least 4.5:1 contrast idle and hovered", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation("custom-header-selector");
    await expectVisitedLinkContrast(page, "custom-header-selector");
  });
});

/**
 * Negative controls break one paint detail each and prove the focus, contrast
 * and current state checks reject it.
 * Scenario: the default page, some with forced colors, with a missing,
 * transparent or pale focus ring, pale text, a hidden or pale current bar,
 * or a bar on every link.
 * Expected: the check reports the element whose paint breaks.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: remove the focus ring from the links, then run the focus paint
   * check.
   * Expected: the check rejects the first link's missing focus ring.
   */
  test("[IP-V01] A link without a focus ring fails the focus paint check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content: ".usa-in-page-nav__link:focus { outline: none !important; }",
    });
    await expect(expectNavigationFocusPainted(page, "default")).rejects.toThrow(
      /Outline style on a/,
    );
  });

  /**
   * Scenario: make the links' focus ring transparent, then run the focus
   * paint check.
   * Expected: the check rejects the link because focus paints no visible
   * pixels.
   */
  test("[IP-V01] A transparent focus ring fails the focus paint check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__link:focus { outline-color: transparent !important; }",
    });
    await expect(expectNavigationFocusPainted(page, "default")).rejects.toThrow(
      /Keyboard focus must paint visible pixels/,
    );
  });

  /**
   * Scenario: color the title's focus ring pale blue on the white page, then
   * run the ring contrast check.
   * Expected: the check rejects the ring's contrast with the color around it.
   */
  test("[IP-V02] A pale focus ring on the white page fails the ring contrast check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__heading:focus { outline-color: rgb(217, 232, 246) !important; }",
    });
    await expect(expectNavigationRingContrast(page, "default")).rejects.toThrow(
      /Focus ring contrast with the color/,
    );
  });

  /**
   * Scenario: color the link text light gray on the white page, then run
   * the text contrast check.
   * Expected: the check rejects the link text below 4.5:1.
   */
  test("[IP-V03] Pale link text fails the text contrast check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__link:not(.usa-current) { color: rgb(160, 160, 160) !important; }",
    });
    await expect(
      expectTextContrastInEachState(page, "default"),
    ).rejects.toThrow(/must contrast at least 4\.5:1 with its background/);
  });

  /**
   * Scenario: color visited links other than the current one light gray on
   * the white page, then run the visited text contrast check.
   * Expected: the check rejects the first of them, visited, below 4.5:1.
   */
  test("[IP-V03-visited] A pale visited link fails the visited text contrast check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__link:not(.usa-current):visited { color: rgb(160, 160, 160) !important; }",
    });
    await expect(expectVisitedLinkContrast(page, "default")).rejects.toThrow(
      /"Consectetuer adipiscing elit" \(visited\) must contrast at least 4\.5:1 with its background/,
    );
  });

  /**
   * Scenario: hide the current bar, then run the non-color current check.
   * Expected: the check rejects the current link for its missing bar.
   */
  test("[IP-V04] A hidden current bar fails the non-color current check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({ content: hideCurrentBar });
    await expect(expectCurrentNotColorOnly(page)).rejects.toThrow(
      "The current link's bar must be painted",
    );
  });

  /**
   * Scenario: draw the current bar beside every link, then run the
   * non-color current check.
   * Expected: the check rejects the other links for showing the current bar.
   */
  test("[IP-V04] A bar on every link fails the non-color current check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__link::after { content: ''; display: block; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: rgb(27, 27, 27); }",
    });
    await expect(expectCurrentNotColorOnly(page)).rejects.toThrow(
      /must not show the current bar/,
    );
  });

  /**
   * Scenario: color the current bar near-white on the white page, then run
   * the bar contrast check.
   * Expected: the check rejects the bar's contrast.
   */
  test("[IP-V05] A pale current bar fails the bar contrast check", async ({
    page,
    openInPageNavigation,
  }) => {
    await openInPageNavigation();
    await page.addStyleTag({
      content:
        ".usa-in-page-nav__link.usa-current::after { background-color: rgb(220, 222, 224) !important; }",
    });
    await expect(expectCurrentBarContrast(page)).rejects.toThrow(
      /Current bar contrast/,
    );
  });

  /**
   * Scenario: with forced colors emulated, remove the title's focus ring,
   * then run the forced-colors focus check.
   * Expected: the check rejects the missing focus ring.
   */
  test(
    "[IP-V06] A missing focus ring fails the forced-colors focus check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openInPageNavigation }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openInPageNavigation();
      await expectForcedColorsApplied(page);
      await page.addStyleTag({
        content:
          ".usa-in-page-nav__heading:focus { outline: none !important; }",
      });
      await expect(
        expectNavigationFocusPainted(page, "default"),
      ).rejects.toThrow(/Outline style on h4/);
    },
  );
});

/**
 * Positive controls repair one paint detail the way USWDS could and prove
 * the check then accepts it, so a failing check measures the defect.
 * Scenario: the default page with the repaired detail.
 * Expected: the check passes.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: with forced colors emulated, paint the current bar in the
   * ButtonText system color, then run the forced-colors current check.
   * Expected: the check accepts the bar, so it can pass once the current
   * state survives forced colors.
   */
  test(
    "[IP-V07] A ButtonText current bar passes the forced-colors current check",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openInPageNavigation }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openInPageNavigation();
      await page.addStyleTag({
        content:
          ".usa-in-page-nav__link.usa-current::after { background-color: ButtonText !important; }",
      });
      await expectForcedColorsCurrentVisible(page);
    },
  );
});
