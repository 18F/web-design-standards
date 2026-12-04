import { describe } from "vitest";
import { test, expect } from "#components/usa-banner/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { pressAndRelease } from "#support/pointer.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  expectGuidanceOpen,
  isDesktopLayout,
  shownLabel,
  toggle,
} from "#components/usa-banner/assertions.mjs";

/**
 * Scenario: press the mouse on the closed button, then release it on the
 * button or away from it.
 * Expected: the press alone changes nothing; release on the button opens the
 * guidance; release away from it leaves the guidance closed.
 */
async function expectReleaseDecides(page, outside) {
  const button = toggle(page);
  await expectGuidanceOpen(button, false);
  await pressAndRelease(page, button, outside, () =>
    expectGuidanceOpen(button, false),
  );
  await expectGuidanceOpen(button, !outside);
}

/**
 * Scenario: measure the button and hit-test its center and area. From
 * tablet width up the inline button is one line of text, so its spacing
 * from the page's other buttons counts; below it the button spans the
 * banner's header.
 * Expected: the pointer reaches the button at its center, and the button
 * holds an uncovered 24 by 24px square, or from tablet width up is spaced
 * from every other button.
 */
async function expectButtonMeetsMinimum(page) {
  const desktop = await isDesktopLayout(page);
  await expectTargetSizeMinimum(toggle(page), {
    others: page.locator("button"),
    spacing: desktop,
  });
}

/**
 * The banner's button is the one button whose accessible name contains the
 * action text it shows.
 */
async function expectShownLabelNamesButton(page) {
  const label = await shownLabel(page);
  expect(await label.isVisible(), "The shown label must be visible").toBe(true);
  const text = normalizeSpace(await label.innerText());
  expect(text, "Shown label text").not.toBe("");
  expect(
    await toggle(page)
      .and(page.getByRole("button", { name: text }))
      .count(),
    `Buttons named with "${text}"`,
  ).toBe(1);
}

/**
 * Scenario: read the text shown on the closed button and look the button up
 * by that text; from tablet width up, open the guidance with a click and do
 * it again. Below tablet width the open button shows only its close icon,
 * with its label visually hidden, so it shows no text to compare.
 * Expected: the banner's button is the one button whose accessible name
 * contains the text it shows, closed and, from tablet width up, open.
 */
async function expectShownLabelInName(page) {
  await expectShownLabelNamesButton(page);
  if (!(await isDesktopLayout(page))) return;
  const button = toggle(page);
  await button.click();
  await expectGuidanceOpen(button, true);
  await expectShownLabelNamesButton(page);
}

describe("default variant", () => {
  test("[BN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectReleaseDecides(page, false);
  });

  test("[BN-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectReleaseDecides(page, true);
  });

  test("[BN-P02] The button is at least 24px or spaced apart", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectButtonMeetsMinimum(page);
  });

  test("[BN-P03] The button's name contains the text it shows, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default");
    await expectShownLabelInName(page);
  });

  test("[BN-P01-mobile] A mouse press opens nothing until release on the mobile button", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectReleaseDecides(page, false);
  });

  test("[BN-P01-mobile] A mouse release away from the mobile button cancels the toggle", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectReleaseDecides(page, true);
  });

  test("[BN-P02-mobile] The mobile button is at least 24px or spaced apart", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectButtonMeetsMinimum(page);
  });

  test("[BN-P03-mobile] The mobile button's name contains the text it shows", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("default");
    await expectShownLabelInName(page);
  });
});

describe("default-spanish variant", () => {
  test("[BN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectReleaseDecides(page, false);
  });

  test("[BN-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectReleaseDecides(page, true);
  });

  test("[BN-P02] The button is at least 24px or spaced apart", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectButtonMeetsMinimum(page);
  });

  test("[BN-P03] The button's name contains the text it shows, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("default-spanish");
    await expectShownLabelInName(page);
  });
});

describe("mil variant", () => {
  test("[BN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectReleaseDecides(page, false);
  });

  test("[BN-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectReleaseDecides(page, true);
  });

  test("[BN-P02] The button is at least 24px or spaced apart", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectButtonMeetsMinimum(page);
  });

  test("[BN-P03] The button's name contains the text it shows, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil");
    await expectShownLabelInName(page);
  });
});

describe("mil-spanish variant", () => {
  test("[BN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectReleaseDecides(page, false);
  });

  test("[BN-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectReleaseDecides(page, true);
  });

  test("[BN-P02] The button is at least 24px or spaced apart", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectButtonMeetsMinimum(page);
  });

  test("[BN-P03] The button's name contains the text it shows, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("mil-spanish");
    await expectShownLabelInName(page);
  });
});

describe("consumer web component example", () => {
  test("[BN-P01] A mouse press opens nothing until release on the button", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectReleaseDecides(page, false);
  });

  test("[BN-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectReleaseDecides(page, true);
  });

  test("[BN-P02] The button is at least 24px or spaced apart", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectButtonMeetsMinimum(page);
  });

  test("[BN-P03] The button's name contains the text it shows, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component");
    await expectShownLabelInName(page);
  });

  test("[BN-P01-mobile] A mouse press opens nothing until release on the mobile button", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectReleaseDecides(page, false);
  });

  test("[BN-P01-mobile] A mouse release away from the mobile button cancels the toggle", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectReleaseDecides(page, true);
  });

  test("[BN-P02-mobile] The mobile button is at least 24px or spaced apart", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectButtonMeetsMinimum(page);
  });

  test("[BN-P03-mobile] The mobile button's name contains the text it shows", async ({
    page,
    openBanner,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openBanner("web-component");
    await expectShownLabelInName(page);
  });
});

describe("consumer Spanish web component example", () => {
  test("[BN-P03] The button's name contains the text it shows, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-spanish");
    await expectShownLabelInName(page);
  });
});

describe("consumer mil web component example", () => {
  test("[BN-P03] The button's name contains the text it shows, closed and open", async ({
    page,
    openBanner,
  }) => {
    await openBanner("web-component-mil");
    await expectShownLabelInName(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default story's button opens its guidance on mousedown.
   * Expected: the release check rejects the guidance that opens while the
   * mouse is still down.
   */
  test(
    "[BN-P01] Guidance that opens on mousedown fails the release check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await toggle(page).evaluate((button) =>
        button.addEventListener("mousedown", () => button.click(), {
          once: true,
        }),
      );
      await expect(expectReleaseDecides(page, true)).rejects.toThrow(
        /Banner guidance state/,
      );
    },
  );

  /**
   * Scenario: the default story's full-width mobile button is cut to 16px
   * tall.
   * Expected: the target size check rejects the button with no 24px square.
   */
  test(
    "[BN-P02-mobile] An undersized mobile button fails the target size check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await page.addStyleTag({
        content:
          ".usa-banner__button { bottom: auto !important; height: 16px !important; }",
      });
      await expect(expectButtonMeetsMinimum(page)).rejects.toThrow(
        /holds no uncovered 24x24 square/,
      );
    },
  );

  /**
   * Scenario: the page's Before banner button is placed 2px above the
   * default story's inline button.
   * Expected: the target size check rejects the button whose 24px circle
   * meets its neighbor.
   */
  test(
    "[BN-P02] An undersized button beside another fails the target size check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      const box = await toggle(page).boundingBox();
      await page.addStyleTag({
        content: `#before-banner { position: absolute; z-index: 1; left: ${box.x}px; top: ${box.y - 22}px; height: 20px; }`,
      });
      await expect(expectButtonMeetsMinimum(page)).rejects.toThrow(
        /circle meets/,
      );
    },
  );

  /**
   * Scenario: the default story's button gets aria-label "Choose".
   * Expected: the label check rejects the name that lacks the text it shows.
   */
  test(
    "[BN-P03] A button name without its shown text fails the label check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await toggle(page).evaluate((button) =>
        button.setAttribute("aria-label", "Choose"),
      );
      await expect(expectShownLabelInName(page)).rejects.toThrow(
        /Buttons named with "Here’s how you know"/,
      );
    },
  );

  /**
   * Scenario: the default story's button takes aria-label "Close" when a
   * click opens its guidance.
   * Expected: the label check rejects the open button's name, which lacks
   * the text it shows.
   */
  test(
    "[BN-P03] A button renamed once open fails the label check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await openBanner("default");
      await toggle(page).evaluate((button) =>
        button.addEventListener("click", () =>
          button.setAttribute("aria-label", "Close"),
        ),
      );
      await expect(expectShownLabelInName(page)).rejects.toThrow(
        /Buttons named with "Here’s how you know"/,
      );
    },
  );

  /**
   * Scenario: the default story's mobile button gets aria-label "Choose".
   * Expected: the label check rejects the name that lacks the header action
   * text shown on the button.
   */
  test(
    "[BN-P03-mobile] A mobile button name without its shown text fails the label check",
    { tags: ["control"] },
    async ({ page, openBanner }) => {
      await page.setViewportSize(narrowViewport);
      await openBanner("default");
      await toggle(page).evaluate((button) =>
        button.setAttribute("aria-label", "Choose"),
      );
      await expect(expectShownLabelInName(page)).rejects.toThrow(
        /Buttons named with "Here’s how you know"/,
      );
    },
  );
});
