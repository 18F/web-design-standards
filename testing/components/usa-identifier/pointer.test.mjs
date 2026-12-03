import { describe } from "vitest";
import { test, expect } from "#components/usa-identifier/browser.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import { viewports } from "#components/usa-identifier/assertions.mjs";
import {
  clicks,
  links,
  linksOf,
  logoLinks,
  requiredLinks,
  usagovLink,
} from "#components/usa-identifier/identifier.mjs";

/**
 * The links measured for size: the disclaimer's agency links sit inside its
 * sentence, where line height sets their size, so they are left out as
 * targets but still count as neighbors.
 */
const sizedLinks = `${logoLinks}, ${requiredLinks}, ${usagovLink}`;

/**
 * Scenario: at 1280px and at 320px, measure each logo, each required link
 * and the USA.gov link against every link in the identifier.
 * Expected: each is an uncovered 24px square, or its 24px spacing circle
 * meets no other link.
 */
async function expectLinksLargeEnough(page, variant) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await expectTargetSizeMinimum(page.locator(sizedLinks), {
      others: page.locator(links),
      minimumCount: linksOf(variant).filter(({ kind }) => kind !== "disclaimer")
        .length,
    });
  }
}

/**
 * Scenario: press the mouse on each link, move to the page corner and
 * release; then press and release on the link.
 * Expected: nothing is activated on the press or the cancelled release; a
 * release on the link activates it once.
 */
async function expectPressCancels(page, variant) {
  const all = page.locator(links);
  const activated = [];
  for (const [index, { label }] of linksOf(variant).entries()) {
    const pending = async () =>
      expect(
        await clicks(page),
        `Pressing "${label}" must not activate it`,
      ).toEqual(activated);
    await all.nth(index).scrollIntoViewIfNeeded();
    await pressAndRelease(page, all.nth(index), true, pending);
    expect(
      await clicks(page),
      `Releasing off "${label}" must not activate it`,
    ).toEqual(activated);
    await pressAndRelease(page, all.nth(index), false, pending);
    activated.push(index);
    expect(
      await clicks(page),
      `Releasing on "${label}" must activate it once`,
    ).toEqual(activated);
  }
}

/**
 * Scenario: compare each text link's accessible name with its visible text.
 * Expected: every name contains the text shown, so speech input can say
 * what it sees.
 */
async function expectNamesContainLabels(page) {
  await expectLabelsInNames(page, { fields: [], buttons: page.locator(links) });
}

describe("default variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectLinksLargeEnough(page, "default");
  });

  test("[ID-P02] A link activates only when the mouse is released on it", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectPressCancels(page, "default");
  });

  test("[ID-P03] Accessible names contain the visible labels", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await expectNamesContainLabels(page);
  });
});

describe("default-spanish variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default-spanish");
    await expectLinksLargeEnough(page, "default-spanish");
  });
});

describe("multiple-logos variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectLinksLargeEnough(page, "multiple-logos");
  });

  test("[ID-P02] A link activates only when the mouse is released on it", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await expectPressCancels(page, "multiple-logos");
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectLinksLargeEnough(page, "multiple-logos-spanish");
  });

  test("[ID-P03] Accessible names contain the visible labels", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos-spanish");
    await expectNamesContainLabels(page);
  });
});

describe("no-logos variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectLinksLargeEnough(page, "no-logos");
  });

  test("[ID-P03] Accessible names contain the visible labels", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos");
    await expectNamesContainLabels(page);
  });
});

describe("no-logos-spanish variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectLinksLargeEnough(page, "no-logos-spanish");
  });

  test("[ID-P02] A link activates only when the mouse is released on it", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("no-logos-spanish");
    await expectPressCancels(page, "no-logos-spanish");
  });
});

describe("taxpayer-disclaimer variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectLinksLargeEnough(page, "taxpayer-disclaimer");
  });

  test("[ID-P03] Accessible names contain the visible labels", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer");
    await expectNamesContainLabels(page);
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  test("[ID-P01] Links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectLinksLargeEnough(page, "taxpayer-disclaimer-spanish");
  });

  test("[ID-P02] A link activates only when the mouse is released on it", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("taxpayer-disclaimer-spanish");
    await expectPressCancels(page, "taxpayer-disclaimer-spanish");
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
   * Scenario: shrink the required links to 12px tall and close the gaps
   * between their items, then run the target size check.
   * Expected: the check rejects them because each spacing circle meets a
   * neighbor.
   */
  test("[ID-P01] A 12px required link pressed against its neighbors fails the target size check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page.addStyleTag({
      content:
        ".usa-identifier__required-links-item { margin: 0 !important; padding: 0 !important; } .usa-identifier__required-link { display: block !important; height: 12px !important; font-size: 10px !important; line-height: 12px !important; overflow: hidden; }",
    });
    await expect(expectLinksLargeEnough(page, "default")).rejects.toThrow(
      /x12\.0 CSS px .* circle meets/,
    );
  });

  /**
   * Scenario: make the logo links activate on mousedown, then run the
   * cancellation check.
   * Expected: the check rejects the press that activates the first logo.
   */
  test("[ID-P02] A link that activates on press fails the cancellation check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("multiple-logos");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const link = event.target.closest(".usa-identifier__logo");
        if (link) link.click();
      }),
    );
    await expect(expectPressCancels(page, "multiple-logos")).rejects.toThrow(
      'Pressing "<Parent agency> logo" must not activate it',
    );
  });

  /**
   * Scenario: name the accessibility statement link "Help" with aria-label,
   * then run the name check.
   * Expected: the check rejects the name, which lacks the visible label.
   */
  test("[ID-P03] A link named apart from its label fails the name check", async ({
    page,
    openIdentifier,
  }) => {
    await openIdentifier("default");
    await page
      .locator(links)
      .nth(3)
      .evaluate((link) => link.setAttribute("aria-label", "Help"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Help" lacks "Accessibility statement"',
    );
  });
});
