import { describe } from "vitest";
import axe from "axe-core";
import { test, expect } from "#components/usa-header/browser.mjs";
import { expectNoAxeViolations } from "#support/axe.mjs";
import {
  allSubmenuButtons,
  closeButton,
  mobileViewport,
} from "#components/usa-header/header.mjs";
import { openMobileNavWithKeyboard } from "#components/usa-header/assertions.mjs";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const closeSelector = ".usa-nav__close";

/**
 * Scenario: run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the desktop
 * header, closed and with each submenu open.
 * Expected: no violations in any state.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsOnDesktop(page) {
  await expectNoAxeViolations(page, { tags: wcagTags });
  for (const button of await allSubmenuButtons(page)) {
    await button.click();
    await expectNoAxeViolations(page, { tags: wcagTags });
    await button.click();
  }
}

// expectNoAxeViolations in #support/axe.mjs always runs on the whole
// document. This runs the same rules on an axe context, so the element with a
// known defect can be checked apart from the rest of the page.
async function expectNoAxeViolationsInContext(page, context) {
  await page.addScriptTag({ content: axe.source });
  const { violations } = await page.evaluate(
    ([include, values]) =>
      window.axe.run(include, { runOnly: { type: "tag", values } }),
    [context, wcagTags],
  );
  expect(
    violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
}

/**
 * Scenario: run the same axe rules with the mobile navigation open.
 * Expected: no violations.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsInMobileNav(page) {
  await page.setViewportSize(mobileViewport);
  await openMobileNavWithKeyboard(page);
  await expectNoAxeViolations(page, { tags: wcagTags });
}

/**
 * Scenario: run the same axe rules with the mobile navigation open, on
 * everything but the close button.
 * Expected: no violations.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsAroundClose(page) {
  await page.setViewportSize(mobileViewport);
  await openMobileNavWithKeyboard(page);
  await expectNoAxeViolationsInContext(page, { exclude: [closeSelector] });
}

/**
 * Scenario: run the same axe rules with the mobile navigation open, on the
 * close button alone.
 * Expected: no violations.
 * Source: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
 */
async function expectNoAxeViolationsOnClose(page) {
  await page.setViewportSize(mobileViewport);
  await openMobileNavWithKeyboard(page);
  expect(await closeButton(page).isVisible(), "Close button").toBe(true);
  await expectNoAxeViolationsInContext(page, { include: [closeSelector] });
}

describe("default variant", () => {
  test("[HD-A01] Axe reports no violations on the desktop header, closed or open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectNoAxeViolationsOnDesktop(page);
  });

  test("[HD-A01-mobile] Axe reports no violations in the open mobile navigation", async ({
    page,
    openHeader,
  }) => {
    await openHeader("default");
    await expectNoAxeViolationsInMobileNav(page);
  });
});

describe("megamenu variant", () => {
  test("[HD-A01] Axe reports no violations on the desktop header, closed or open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectNoAxeViolationsOnDesktop(page);
  });

  test("[HD-A01-mobile] Axe reports no violations in the open mobile navigation apart from the close button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("megamenu");
    await expectNoAxeViolationsAroundClose(page);
  });

  /**
   * Scenario: open the megamenu header's panel with the keyboard in the
   * 800px layout and run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the close
   * button alone.
   * Expected: no violations; in particular the icon-only button has a
   * discernible name.
   */
  test(
    "[HD-A01-mobile] Axe reports no violations on the mobile close button",
    { tags: ["HD-CLOSE-NAME-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("megamenu");
      await expectNoAxeViolationsOnClose(page);
    },
  );
});

describe("extended variant", () => {
  test("[HD-A01] Axe reports no violations on the desktop header, closed or open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectNoAxeViolationsOnDesktop(page);
  });

  test("[HD-A01-mobile] Axe reports no violations in the open mobile navigation apart from the close button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended");
    await expectNoAxeViolationsAroundClose(page);
  });

  /**
   * Scenario: open the extended header's panel with the keyboard in the 800px
   * layout and run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the close button
   * alone.
   * Expected: no violations; in particular the icon-only button has a
   * discernible name.
   */
  test(
    "[HD-A01-mobile] Axe reports no violations on the mobile close button",
    { tags: ["HD-CLOSE-NAME-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("extended");
      await expectNoAxeViolationsOnClose(page);
    },
  );
});

describe("extended megamenu variant", () => {
  test("[HD-A01] Axe reports no violations on the desktop header, closed or open", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectNoAxeViolationsOnDesktop(page);
  });

  test("[HD-A01-mobile] Axe reports no violations in the open mobile navigation apart from the close button", async ({
    page,
    openHeader,
  }) => {
    await openHeader("extended-megamenu");
    await expectNoAxeViolationsAroundClose(page);
  });

  /**
   * Scenario: open the extended megamenu header's panel with the keyboard in
   * the 800px layout and run axe WCAG 2.0, 2.1 and 2.2 A and AA rules on the
   * close button alone.
   * Expected: no violations; in particular the icon-only button has a
   * discernible name.
   */
  test(
    "[HD-A01-mobile] Axe reports no violations on the mobile close button",
    { tags: ["HD-CLOSE-NAME-MISSING"] },
    async ({ page, openHeader }) => {
      await openHeader("extended-megamenu");
      await expectNoAxeViolationsOnClose(page);
    },
  );
});
