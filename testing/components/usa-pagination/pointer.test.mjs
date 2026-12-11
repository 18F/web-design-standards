import { describe } from "vitest";
import { test, expect } from "#components/usa-pagination/browser.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  clicks,
  controlAt,
  controls,
  shownItems,
} from "#components/usa-pagination/pagination.mjs";

/**
 * Scenario: at 1280px and at 320px, measure every arrow and page the layout
 * shows.
 * Expected: each is an uncovered 24px square, or its 24px spacing circle
 * meets no other control.
 */
async function expectControlsLargeEnough(page, variant) {
  for (const viewport of [desktopContext.viewport, narrowViewport]) {
    await page.setViewportSize(viewport);
    await expectTargetSizeMinimum(page.locator(controls), {
      minimumCount: (await shownItems(page, variant, { controlsOnly: true }))
        .length,
    });
  }
}

/**
 * Scenario: press the mouse on each arrow and page, move to the page corner
 * and release; then press and release on the control.
 * Expected: nothing is activated on the press or the cancelled release; a
 * release on the control activates it once.
 */
async function expectPressCancels(page, variant) {
  const activated = [];
  for (const control of await shownItems(page, variant, {
    controlsOnly: true,
  })) {
    const { label } = control;
    const target = controlAt(page, control);
    const pending = async () =>
      expect(
        await clicks(page),
        `Pressing "${label}" must not activate it`,
      ).toEqual(activated);
    await pressAndRelease(page, target, true, pending);
    expect(
      await clicks(page),
      `Releasing off "${label}" must not activate it`,
    ).toEqual(activated);
    await pressAndRelease(page, target, false, pending);
    activated.push(label);
    expect(
      await clicks(page),
      `Releasing on "${label}" must activate it once`,
    ).toEqual(activated);
  }
}

/**
 * Scenario: at 1280px, where the arrows show their words, compare each
 * control's accessible name with its visible text.
 * Expected: every name contains the text shown, the arrow's word or the
 * page number, so speech input can say what it sees.
 */
async function expectNamesContainLabels(page) {
  await expectLabelsInNames(page, {
    fields: [],
    buttons: page.locator(controls),
  });
}

describe("default variant", () => {
  test("[PG-P01] Arrows and pages are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectControlsLargeEnough(page, "default");
  });

  test("[PG-P02] A control activates only when the mouse is released on it", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectPressCancels(page, "default");
  });

  test("[PG-P03] Accessible names contain the visible labels", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await expectNamesContainLabels(page);
  });
});

describe("unbounded variant", () => {
  test("[PG-P01] Arrows and pages are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("unbounded");
    await expectControlsLargeEnough(page, "unbounded");
  });

  test("[PG-P03] Accessible names contain the visible labels", async ({
    page,
    openPagination,
  }) => {
    await openPagination("unbounded");
    await expectNamesContainLabels(page);
  });
});

describe("buttons variant", () => {
  test("[PG-P01] Arrows and pages are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectControlsLargeEnough(page, "buttons");
  });

  test("[PG-P02] A control activates only when the mouse is released on it", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectPressCancels(page, "buttons");
  });

  test("[PG-P03] Accessible names contain the visible labels", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await expectNamesContainLabels(page);
  });
});

describe("spanish variant", () => {
  test("[PG-P01] Arrows and pages are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish");
    await expectControlsLargeEnough(page, "spanish");
  });

  test("[PG-P03] Accessible names contain the visible labels", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish");
    await expectNamesContainLabels(page);
  });
});

describe("spanish-unbounded variant", () => {
  test("[PG-P01] Arrows and pages are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish-unbounded");
    await expectControlsLargeEnough(page, "spanish-unbounded");
  });

  test("[PG-P03] Accessible names contain the visible labels", async ({
    page,
    openPagination,
  }) => {
    await openPagination("spanish-unbounded");
    await expectNamesContainLabels(page);
  });
});

describe("test variant", () => {
  test("[PG-P01] Arrows and pages are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectControlsLargeEnough(page, "test");
  });

  test("[PG-P03] Accessible names contain the visible labels", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test");
    await expectNamesContainLabels(page);
  });
});

describe("test-elements variant", () => {
  test("[PG-P01] Arrows and pages are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
    await expectControlsLargeEnough(page, "test-elements");
  });

  test("[PG-P02] A control activates only when the mouse is released on it", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
    await expectPressCancels(page, "test-elements");
  });

  test("[PG-P03] Accessible names contain the visible labels", async ({
    page,
    openPagination,
  }) => {
    await openPagination("test-elements");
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
   * Scenario: shrink every page to 12px with no margins, padding or border,
   * then run the target size check.
   * Expected: the check rejects them because each spacing circle meets a
   * neighbor.
   */
  test("[PG-P01] A 12px page pressed against its neighbors fails the target size check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await page.addStyleTag({
      content:
        ".usa-pagination__page-no { min-width: 0 !important; height: 12px !important; margin: 0 !important; } .usa-pagination__button { padding: 0 !important; border: 0 !important; font-size: 10px !important; width: 12px !important; height: 12px !important; overflow: hidden; }",
    });
    await expect(expectControlsLargeEnough(page, "default")).rejects.toThrow(
      /x12\.0 CSS px .* circle meets/,
    );
  });

  /**
   * Scenario: make the page buttons activate on mousedown, then run the
   * cancellation check.
   * Expected: the check rejects the press that activates page 1.
   */
  test("[PG-P02] A page that activates on press fails the cancellation check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("buttons");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const button = event.target.closest(".usa-pagination__button");
        if (button) button.click();
      }),
    );
    await expect(expectPressCancels(page, "buttons")).rejects.toThrow(
      'Pressing "Page 1" must not activate it',
    );
  });

  /**
   * Scenario: name the next arrow "Continue" with aria-label, then run the
   * name check.
   * Expected: the check rejects the name, which lacks the visible word.
   */
  test("[PG-P03] An arrow named apart from its word fails the name check", async ({
    page,
    openPagination,
  }) => {
    await openPagination("default");
    await page
      .locator(".usa-pagination__next-page")
      .evaluate((link) => link.setAttribute("aria-label", "Continue"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Continue" lacks "Next"',
    );
  });
});
