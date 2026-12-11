import { describe } from "vitest";
import { test, expect } from "#components/usa-site-alert/browser.mjs";
import { recordsOf } from "#support/activation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import {
  expectTargetSizeMinimum,
  inlineTargetProblems,
  measureInlineTargets,
  measureTargets,
  targetSizeProblems,
} from "#support/target-size.mjs";
import { alerts, links } from "#components/usa-site-alert/site-alert.mjs";

const clicks = recordsOf("siteAlertClicks");

/**
 * Scenario: at 1280px, measure every link.
 * Expected: each is an uncovered 24px square, or its 24px spacing circle
 * meets no other link.
 */
async function expectLinksLargeEnough(page, variant) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await expectTargetSizeMinimum(page.locator(links), {
    minimumCount: alerts[variant].links.length,
  });
}

/**
 * Scenario: at 320px, measure every link as a pointer target and as a link
 * in running text: its display, the other words of its block, the height of
 * each line it spans and what the pointer hits at each line's center.
 * Expected: a link laid out inline among other words, no line of it taller
 * than the text around it, has its size set by the text it is part of, and
 * the pointer reaches it at the center of every line; any other link is a
 * 24px square or spaced apart.
 */
async function expectLinksLargeEnoughOrInline(page, variant) {
  await page.setViewportSize(narrowViewport);
  const measurements = await measureTargets(page.locator(links));
  expect(measurements.length, "Links measured").toBe(
    alerts[variant].links.length,
  );
  const inline = await measureInlineTargets(page.locator(links));
  const problems = measurements.flatMap((measurement, index) => {
    const sentence = inlineTargetProblems(inline[index], { reach: false });
    if (!sentence.length)
      return inlineTargetProblems(inline[index]).map(
        (problem) => `${measurement.name} ${problem}`,
      );
    const size = targetSizeProblems(measurement);
    return size.length
      ? [
          `${measurement.name} ${size.join(" and ")}, and ${sentence.join(" and ")}`,
        ]
      : [];
  });
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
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
  for (const [index, label] of alerts[variant].links.entries()) {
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
  test("[SA-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectLinksLargeEnough(page, "default");
  });

  test("[SA-P02] Links are at least 24px, spaced apart or inline in a sentence at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectLinksLargeEnoughOrInline(page, "default");
  });

  test("[SA-P03] A link activates only when the mouse is released on it", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectPressCancels(page, "default");
  });

  test("[SA-P04] Accessible names contain the visible labels", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await expectNamesContainLabels(page);
  });
});

describe("info variant", () => {
  test("[SA-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectLinksLargeEnough(page, "info");
  });

  test("[SA-P02] Links are at least 24px, spaced apart or inline in a sentence at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectLinksLargeEnoughOrInline(page, "info");
  });

  test("[SA-P04] Accessible names contain the visible labels", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("info");
    await expectNamesContainLabels(page);
  });
});

describe("emergency variant", () => {
  test("[SA-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectLinksLargeEnough(page, "emergency");
  });

  test("[SA-P02] Links are at least 24px, spaced apart or inline in a sentence at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectLinksLargeEnoughOrInline(page, "emergency");
  });

  test("[SA-P04] Accessible names contain the visible labels", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency");
    await expectNamesContainLabels(page);
  });
});

describe("emergency-list variant", () => {
  test("[SA-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectLinksLargeEnough(page, "emergency-list");
  });

  test("[SA-P02] Links are at least 24px, spaced apart or inline in a sentence at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectLinksLargeEnoughOrInline(page, "emergency-list");
  });

  test("[SA-P03] A link activates only when the mouse is released on it", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectPressCancels(page, "emergency-list");
  });

  test("[SA-P04] Accessible names contain the visible labels", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await expectNamesContainLabels(page);
  });
});

describe("emergency-no-header variant", () => {
  test("[SA-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectLinksLargeEnough(page, "emergency-no-header");
  });

  test("[SA-P02] Links are at least 24px, spaced apart or inline in a sentence at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectLinksLargeEnoughOrInline(page, "emergency-no-header");
  });

  test("[SA-P04] Accessible names contain the visible labels", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-header");
    await expectNamesContainLabels(page);
  });
});

describe("emergency-no-icon variant", () => {
  test("[SA-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectLinksLargeEnough(page, "emergency-no-icon");
  });

  test("[SA-P02] Links are at least 24px, spaced apart or inline in a sentence at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectLinksLargeEnoughOrInline(page, "emergency-no-icon");
  });

  test("[SA-P04] Accessible names contain the visible labels", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-no-icon");
    await expectNamesContainLabels(page);
  });
});

describe("emergency-slim variant", () => {
  test("[SA-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectLinksLargeEnough(page, "emergency-slim");
  });

  test("[SA-P02] Links are at least 24px, spaced apart or inline in a sentence at 320px", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
    await expectLinksLargeEnoughOrInline(page, "emergency-slim");
  });

  test("[SA-P04] Accessible names contain the visible labels", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-slim");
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
   * Scenario: move the second link up against the first and set both in 8px
   * text, then run the target size check.
   * Expected: the check rejects the first link because its spacing circle
   * meets the second.
   */
  test("[SA-P01] An 8px link touching another link fails the target size check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page
      .locator(links)
      .evaluateAll(([first, second]) => first.after(second));
    await page.addStyleTag({
      content: ".usa-site-alert a { font-size: 8px !important; }",
    });
    await expect(
      expectLinksLargeEnough(page, "emergency-list"),
    ).rejects.toThrow(/circle meets .*"and another link"/);
  });

  /**
   * Scenario: at 320px, make the second list item hold only a link long
   * enough to wrap, then run the inline target check.
   * Expected: the check rejects the wrapped link, whose center falls between
   * its lines, because no sentence text surrounds it.
   */
  test("[SA-P02] A wrapped link alone in its list item fails the inline target check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => {
        link.textContent =
          "Read the whole emergency notice and what to do next";
        link.parentElement.replaceChildren(link);
      });
    await expect(
      expectLinksLargeEnoughOrInline(page, "emergency-list"),
    ).rejects.toThrow("has no other words in its li");
  });

  /**
   * Scenario: at 320px, lay a transparent layer over the default story's
   * message, then run the inline target check.
   * Expected: the check rejects the inline link, whose line the layer covers
   * at its center.
   */
  test("[SA-P02] An inline link under a transparent layer fails the inline target check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("default");
    await page.addStyleTag({
      content:
        '.usa-site-alert .usa-alert__text { position: relative; } .usa-site-alert .usa-alert__text::after { content: ""; position: absolute; inset: 0; }',
    });
    await expect(
      expectLinksLargeEnoughOrInline(page, "default"),
    ).rejects.toThrow(
      "is covered at the center of line 1 by p.usa-alert__text",
    );
  });

  /**
   * Scenario: make the links activate on mousedown, then run the
   * cancellation check.
   * Expected: the check rejects the press that activates the first link.
   */
  test("[SA-P03] A link that activates on press fails the cancellation check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const link = event.target.closest(".usa-site-alert a");
        if (link) link.click();
      }),
    );
    await expect(expectPressCancels(page, "emergency-list")).rejects.toThrow(
      'Pressing "a link" must not activate it',
    );
  });

  /**
   * Scenario: name the second link "Overview" with aria-label, then run the
   * name check.
   * Expected: the check rejects the name, which lacks the visible label.
   */
  test("[SA-P04] A link named apart from its label fails the name check", async ({
    page,
    openSiteAlert,
  }) => {
    await openSiteAlert("emergency-list");
    await page
      .locator(links)
      .nth(1)
      .evaluate((link) => link.setAttribute("aria-label", "Overview"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Overview" lacks "and another link"',
    );
  });
});
