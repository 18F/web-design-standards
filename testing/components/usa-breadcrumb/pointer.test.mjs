import { describe } from "vitest";
import { test, expect } from "#components/usa-breadcrumb/browser.mjs";
import { recordsOf } from "#support/activation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  fullViewport,
  items,
  links,
  parentLink,
  trails,
  wrapViewport,
} from "#components/usa-breadcrumb/breadcrumb.mjs";

const clicks = recordsOf("breadcrumbClicks");

/**
 * The links each example shows whole at 480px. The truncate list does not
 * wrap there: it clips the third link at its edge and draws an ellipsis over
 * the rest, so that link's box is no longer its target.
 */
const wholeAtWrap = {
  default: { selector: links, count: 3 },
  truncate: { selector: `${items}:nth-child(-n+2) a`, count: 2 },
  metadata: { selector: links, count: 3 },
};

/**
 * Scenario: measure every link at 1280px, where the links share one line
 * above the current page, and every link shown whole at 480px, where they
 * wrap; then at 320px measure the parent link, the one crumb the collapsed
 * trail shows.
 * Expected: each is an uncovered 24px square, or its 24px spacing circle
 * meets no other link.
 */
async function expectLinksLargeEnough(page, variant) {
  const all = page.locator(links);
  await page.setViewportSize(fullViewport);
  await expectTargetSizeMinimum(all, {
    minimumCount: trails[variant].links.length,
  });
  await page.setViewportSize(wrapViewport);
  const whole = wholeAtWrap[variant];
  await expectTargetSizeMinimum(page.locator(whole.selector), {
    others: all,
    minimumCount: whole.count,
  });
  await page.setViewportSize(narrowViewport);
  await expectTargetSizeMinimum(page.locator(parentLink), {
    others: page.locator(links),
  });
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
  for (const [index, label] of trails[variant].links.entries()) {
    const pending = async () =>
      expect(
        await clicks(page),
        `Pressing "${label}" must not activate it`,
      ).toEqual(activated);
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
 * Scenario: compare each link's accessible name with its visible text.
 * Expected: every name contains the text shown, so speech input can say
 * what it sees.
 */
async function expectNamesContainLabels(page) {
  await expectLabelsInNames(page, { fields: [], buttons: page.locator(links) });
}

describe("default variant", () => {
  test("[BC-P01] Links are at least 24px or spaced apart at 1280px, 480px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectLinksLargeEnough(page, "default");
  });

  test("[BC-P02] A link activates only when the mouse is released on it", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectPressCancels(page, "default");
  });

  test("[BC-P03] Accessible names contain the visible labels", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await expectNamesContainLabels(page);
  });
});

describe("truncate variant", () => {
  /**
   * At 480px the truncate list clips the third link and draws its ellipsis
   * over the end of it, the cut the text spacing and zoom checks report, so
   * only the first two links are measured there.
   * Scenario: measure every link at 1280px, the first two links at 480px and
   * the parent link at 320px.
   * Expected: each is an uncovered 24px square, or its 24px spacing circle
   * meets no other link.
   */
  test("[BC-P01] Links are at least 24px or spaced apart at 1280px, 480px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectLinksLargeEnough(page, "truncate");
  });

  test("[BC-P02] A link activates only when the mouse is released on it", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("truncate");
    await expectPressCancels(page, "truncate");
  });
});

describe("metadata integration", () => {
  test("[BC-P01] Links are at least 24px or spaced apart at 1280px, 480px and 320px", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectLinksLargeEnough(page, "metadata");
  });

  test("[BC-P03] Accessible names contain the visible labels", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("metadata");
    await expectNamesContainLabels(page);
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
   * Scenario: shrink every link to a 12px square and remove the separators
   * between them, then run the target size check.
   * Expected: the check rejects the links because each spacing circle meets
   * a neighbor.
   */
  test("[BC-P01] A trail of 12px links pressed against each other fails the target size check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.addStyleTag({
      content:
        ".usa-breadcrumb__list-item::after { display: none !important; } .usa-breadcrumb__list-item { margin: 0 !important; } .usa-breadcrumb a { display: inline-block !important; width: 12px !important; height: 12px !important; overflow: hidden; font-size: 10px !important; line-height: 12px !important; vertical-align: top; }",
    });
    await expect(expectLinksLargeEnough(page, "default")).rejects.toThrow(
      /x12\.0 CSS px .* circle meets/,
    );
  });

  /**
   * Scenario: make the links activate on mousedown, then run the
   * cancellation check.
   * Expected: the check rejects the press that activates "Home".
   */
  test("[BC-P02] A link that activates on press fails the cancellation check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const link = event.target.closest(".usa-breadcrumb a");
        if (link) link.click();
      }),
    );
    await expect(expectPressCancels(page, "default")).rejects.toThrow(
      'Pressing "Home" must not activate it',
    );
  });

  /**
   * Scenario: name the "Federal Contracting" link "Overview" with
   * aria-label, then run the name check.
   * Expected: the check rejects the name, which lacks the visible label.
   */
  test("[BC-P03] A link named apart from its label fails the name check", async ({
    page,
    openBreadcrumb,
  }) => {
    await openBreadcrumb("default");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.setAttribute("aria-label", "Overview"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Overview" lacks "Federal Contracting"',
    );
  });
});
