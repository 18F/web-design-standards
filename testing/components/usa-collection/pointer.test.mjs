import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import { viewports } from "#components/usa-collection/assertions.mjs";
import {
  activations,
  layouts,
  links,
  splitTitleLines,
  titleLines,
} from "#components/usa-collection/collection.mjs";

/**
 * Scenario: at 1280px and at 320px, measure each line of every title link,
 * wrapped ones included.
 * Expected: each line is an uncovered 24px square, or its 24px spacing
 * circle meets no line of another title link.
 */
async function expectLinksLargeEnough(page, variant) {
  expect(await page.locator(links).count(), "Title links").toBe(
    layouts[variant].length,
  );
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await splitTitleLines(page);
    for (const index of layouts[variant].keys())
      await expectTargetSizeMinimum(titleLines(page, index), {
        others: page.locator(
          `[data-title-line]:not([data-title-line="${index}"])`,
        ),
      });
  }
}

/**
 * Scenario: press the mouse on the first line of each title link, move to
 * the page corner and release; then press and release on that line.
 * Expected: nothing is activated on the press or the cancelled release; a
 * release on the link activates it once.
 */
async function expectPressCancels(page, variant) {
  await splitTitleLines(page);
  const activated = [];
  for (const [index, { title }] of layouts[variant].entries()) {
    const line = titleLines(page, index).first();
    const pending = async () =>
      expect(
        await activations(page),
        `Pressing "${title}" must not activate it`,
      ).toEqual(activated);
    await pressAndRelease(page, line, true, pending);
    expect(
      await activations(page),
      `Releasing off "${title}" must not activate it`,
    ).toEqual(activated);
    await pressAndRelease(page, line, false, pending);
    activated.push(index);
    expect(
      await activations(page),
      `Releasing on "${title}" must activate it once`,
    ).toEqual(activated);
  }
}

/**
 * Scenario: compare each title link's accessible name with its visible
 * text.
 * Expected: every name contains the text shown, so speech input can say
 * what it sees.
 */
async function expectNamesContainLabels(page) {
  await expectLabelsInNames(page, { fields: [], buttons: page.locator(links) });
}

describe("default variant", () => {
  test("[CL-P01] Title links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectLinksLargeEnough(page, "default");
  });

  test("[CL-P02] A title link activates only when the mouse is released on it", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectPressCancels(page, "default");
  });

  test("[CL-P03] Accessible names contain the visible titles", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectNamesContainLabels(page);
  });
});

describe("fancy-date variant", () => {
  test("[CL-P01] Title links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectLinksLargeEnough(page, "fancy-date");
  });
});

describe("media variant", () => {
  test("[CL-P01] Title links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectLinksLargeEnough(page, "media");
  });

  test("[CL-P03] Accessible names contain the visible titles", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectNamesContainLabels(page);
  });
});

describe("only-headers variant", () => {
  test("[CL-P01] Title links are at least 24px or spaced apart at 1280px and 320px", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectLinksLargeEnough(page, "only-headers");
  });

  test("[CL-P02] A title link activates only when the mouse is released on it", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectPressCancels(page, "only-headers");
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
   * Scenario: set the title links in 10px text on 12px lines and drop the
   * space and source lists between the items, then run the target size
   * check.
   * Expected: the check rejects the first title link because its spacing
   * circle meets the second.
   */
  test("[CL-P01] A title link in 10px text pressed against the next title fails the target size check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await page.addStyleTag({
      content:
        ".usa-collection__item, .usa-collection__heading { margin: 0 !important; padding: 0 !important; border: 0 !important; } .usa-collection__meta { display: none !important; } .usa-collection__heading a { display: block; font-size: 10px; line-height: 12px; white-space: nowrap; }",
    });
    await expect(expectLinksLargeEnough(page, "only-headers")).rejects.toThrow(
      /holds no uncovered 24x24 square and its 24px circle meets span "The USWDS maturity model"/,
    );
  });

  /**
   * Scenario: make the second title link activate on mousedown, then run
   * the cancellation check.
   * Expected: the check rejects the press that activates it.
   */
  test("[CL-P02] A title link that activates on press fails the cancellation check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) =>
        link.addEventListener("mousedown", () => link.click()),
      );
    await expect(expectPressCancels(page, "default")).rejects.toThrow(
      'Pressing "Women-owned small business dashboard" must not activate it',
    );
  });

  /**
   * Scenario: name the third title link "Read more" with aria-label, then
   * run the name check.
   * Expected: the check rejects the name, which lacks the visible title.
   */
  test("[CL-P03] A title link named apart from its title fails the name check", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await page
      .locator(links)
      .nth(2)
      .evaluate((link) => link.setAttribute("aria-label", "Read more"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Read more" lacks "September 2020 updates',
    );
  });
});
