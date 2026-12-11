import { describe } from "vitest";
import { test, expect } from "#components/usa-search/browser.mjs";
import { nextFrames } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  expectSubmissions,
  submit,
  typeQuery,
} from "#components/usa-search/assertions.mjs";

/**
 * Scenario: type a query, press the mouse on the button, then release it on
 * the button or away from it.
 * Expected: the press alone submits nothing; release on the button submits
 * the query once; release away from it submits nothing.
 */
async function expectReleaseDecides(page, outside) {
  const entries = await typeQuery(page);
  await pressAndRelease(page, submit(page), outside, () =>
    expectSubmissions(page, [], "Submissions while pressed"),
  );
  await nextFrames(page);
  await expectSubmissions(
    page,
    outside ? [] : [entries],
    `Submissions after release ${outside ? "away" : "on the button"}`,
  );
}

/**
 * Scenario: measure the field and the button, and hit-test each center and
 * area.
 * Expected: the pointer reaches both at their centers, and each holds an
 * uncovered 24 by 24px square or is spaced from the other.
 */
async function expectTargetsMeetMinimum(page) {
  const controls = page.locator(".usa-search :is(input, button)");
  const targets = await expectTargetSizeMinimum(controls, { minimumCount: 2 });
  expect(targets, "Search targets").toHaveLength(2);
}

/**
 * Scenario: compare the button's accessible name with the text it shows,
 * and the field's name with that text, the field's visible label.
 * Expected: both names contain the visible text.
 */
async function expectVisibleTextInNames(page) {
  const text = normalizeSpace(await submit(page).innerText());
  expect(text, "Visible button text").not.toBe("");
  await expectLabelsInNames(page, { fields: [], buttons: submit(page) });
  expect(
    await page.getByRole("searchbox", { name: text }).count(),
    `Search boxes named with "${text}"`,
  ).toBe(1);
}

describe("default variant", () => {
  test("[SR-P01] A mouse press submits nothing until release on the button", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectReleaseDecides(page, false);
  });

  test("[SR-P01] A mouse release away from the button cancels the submission", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectReleaseDecides(page, true);
  });

  test("[SR-P02] The field and the button are at least 24px or spaced apart", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectTargetsMeetMinimum(page);
  });

  test("[SR-P02-narrow] The field and the button are at least 24px or spaced apart at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("default");
    await expectTargetsMeetMinimum(page);
  });

  test("[SR-P03] The button and field names contain the button's visible text", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectVisibleTextInNames(page);
  });
});

describe("big variant", () => {
  test("[SR-P01] A mouse press submits nothing until release on the button", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectReleaseDecides(page, false);
  });

  test("[SR-P01] A mouse release away from the button cancels the submission", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectReleaseDecides(page, true);
  });

  test("[SR-P02] The field and the button are at least 24px or spaced apart", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectTargetsMeetMinimum(page);
  });

  test("[SR-P02-narrow] The field and the button are at least 24px or spaced apart at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("big");
    await expectTargetsMeetMinimum(page);
  });

  test("[SR-P03] The button and field names contain the button's visible text", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectVisibleTextInNames(page);
  });
});

describe("small variant", () => {
  test("[SR-P01] A mouse press submits nothing until release on the button", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectReleaseDecides(page, false);
  });

  test("[SR-P01] A mouse release away from the button cancels the submission", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectReleaseDecides(page, true);
  });

  test("[SR-P02] The field and the button are at least 24px or spaced apart", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectTargetsMeetMinimum(page);
  });

  test("[SR-P02-narrow] The field and the button are at least 24px or spaced apart at 320px", async ({
    page,
    openSearch,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openSearch("small");
    await expectTargetsMeetMinimum(page);
  });
});

describe("lang-es variant", () => {
  test("[SR-P03] The button and field names contain the button's visible text", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectVisibleTextInNames(page);
  });
});

describe("big-lang-es variant", () => {
  test("[SR-P03] The button and field names contain the button's visible text", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectVisibleTextInNames(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default button submits its form on mousedown.
   * Expected: the release check rejects the submission while the mouse is
   * still down.
   */
  test(
    "[SR-P01] A button that submits on mousedown fails the release check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await submit(page).evaluate((button) =>
        button.addEventListener(
          "mousedown",
          () => button.form.requestSubmit(),
          {
            once: true,
          },
        ),
      );
      await expect(expectReleaseDecides(page, true)).rejects.toThrow(
        /Submissions while pressed/,
      );
    },
  );

  /**
   * Scenario: shrink the small button to 16 by 16px with no padding, against
   * the field.
   * Expected: the target size check rejects the button.
   */
  test(
    "[SR-P02] An undersized button fails the target size check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("small");
      await page.addStyleTag({
        content:
          ".usa-search [type=submit] { height: 16px !important; width: 16px !important; min-width: 0 !important; padding: 0 !important; }",
      });
      await expect(expectTargetsMeetMinimum(page)).rejects.toThrow(
        /holds no uncovered 24x24 square/,
      );
    },
  );

  /**
   * Scenario: the default button gets aria-label "Go".
   * Expected: the label check rejects the name that lacks "Search".
   */
  test(
    "[SR-P03] A button name without its visible text fails the label check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await submit(page).evaluate((button) =>
        button.setAttribute("aria-label", "Go"),
      );
      await expect(expectVisibleTextInNames(page)).rejects.toThrow(
        /"Go" lacks "Search"/,
      );
    },
  );
});
