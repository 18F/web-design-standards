import { describe } from "vitest";
import { test, expect } from "#components/usa-summary-box/browser.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import { desktopContext } from "#support/isolation.mjs";
import {
  clicks,
  expectEachLinkOnOneLine,
  labels,
  links,
  viewports,
} from "#components/usa-summary-box/summary-box.mjs";

/**
 * Scenario: at 1280px, where every link fits on one line, measure every link.
 * Expected: each is an uncovered 24px square, or its 24px spacing circle
 * meets no other link.
 */
async function expectLinksLargeEnough(page) {
  await page.setViewportSize(desktopContext.viewport);
  await expectEachLinkOnOneLine(page);
  await expectTargetSizeMinimum(page.locator(links), {
    minimumCount: labels.length,
  });
}

/**
 * Scenario: at 1280px and at 320px, read each link's display and the words of
 * its list item outside every link.
 * Expected: every link is inline and its item has words of its own, so each
 * link sits in a sentence and its size follows the sentence's line height,
 * which the inline exception covers, including the link that wraps at
 * 320px.
 */
async function expectLinksInSentences(page) {
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    const facts = await page.locator(links).evaluateAll((elements) =>
      elements.map((link) => {
        const item = link.closest("li");
        let words = item.textContent;
        for (const other of item.querySelectorAll("a"))
          words = words.replace(other.textContent, " ");
        return {
          display: getComputedStyle(link).display,
          words: words.split(/\s+/).filter((word) => /\w/.test(word)).length,
        };
      }),
    );
    expect(facts, "Links").toHaveLength(labels.length);
    for (const [index, { display, words }] of facts.entries()) {
      expect(
        display,
        `Display of "${labels[index]}" at ${viewport.width}px`,
      ).toBe("inline");
      expect(
        words,
        `Words of the sentence around "${labels[index]}" at ${viewport.width}px`,
      ).toBeGreaterThan(0);
    }
  }
}

/**
 * Scenario: at 1280px, where every link fits on one line, press the mouse on
 * each link, move to the page corner and release; then press and release on
 * the link.
 * Expected: nothing is activated on the press or the cancelled release; a
 * release on the link activates it once.
 */
async function expectPressCancels(page) {
  await page.setViewportSize(desktopContext.viewport);
  await expectEachLinkOnOneLine(page);
  const all = page.locator(links);
  const activated = [];
  for (const [index, label] of labels.entries()) {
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
  test("[SB-P01] Links are at least 24px or spaced apart at 1280px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectLinksLargeEnough(page);
  });

  test("[SB-P02] Every link sits inline in a sentence at 1280px and 320px", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectLinksInSentences(page);
  });

  test("[SB-P03] A link activates only when the mouse is released on it", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectPressCancels(page);
  });

  test("[SB-P04] Accessible names contain the visible labels", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await expectNamesContainLabels(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: hide the words of the last item and shrink its two links to
   * 8px text, so "home" presses against "car", then run the target size
   * check.
   * Expected: the check rejects "home", whose spacing circle meets "car".
   */
  test("[SB-P01] A small link pressed against its neighbor fails the target size check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box li:nth-child(4) { font-size: 0 !important; } .usa-summary-box li:nth-child(4) .usa-summary-box__link { font-size: 8px !important; line-height: 10px !important; }",
    });
    await expect(expectLinksLargeEnough(page)).rejects.toThrow(
      /"home" .* circle meets a\.usa-summary-box__link "car"/,
    );
  });

  /**
   * Scenario: show the "frostbite" link as a block, then run the inline
   * check.
   * Expected: the check rejects the link, which no longer sits in its
   * sentence's line.
   */
  test("[SB-P02] A link shown as a block fails the inline check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.addStyleTag({
      content:
        ".usa-summary-box li:nth-child(3) .usa-summary-box__link:first-child { display: block; }",
    });
    await expect(expectLinksInSentences(page)).rejects.toThrow(
      'Display of "frostbite" at 1280px',
    );
  });

  /**
   * Scenario: remove the words around the second item's link, so the link is
   * all its item shows, then run the inline check.
   * Expected: the check rejects the link, which no longer sits in a
   * sentence.
   */
  test("[SB-P02] A link that is its item's only text fails the inline check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page
      .locator(".usa-summary-box li")
      .nth(1)
      .evaluate((item) =>
        item.replaceChildren(item.querySelector(".usa-summary-box__link")),
      );
    await expect(expectLinksInSentences(page)).rejects.toThrow(
      `Words of the sentence around "your community’s warning system" at 1280px`,
    );
  });

  /**
   * Scenario: make the links in the third item activate on mousedown, then
   * run the cancellation check.
   * Expected: the check rejects the press that activates "frostbite".
   */
  test("[SB-P03] A link that activates on press fails the cancellation check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const link = event.target.closest(
          ".usa-summary-box li:nth-child(3) .usa-summary-box__link",
        );
        if (link) link.click();
      }),
    );
    await expect(expectPressCancels(page)).rejects.toThrow(
      'Pressing "frostbite" must not activate it',
    );
  });

  /**
   * Scenario: name the "home" link "Supplies" with aria-label, then run the
   * name check.
   * Expected: the check rejects the name, which lacks the visible label.
   */
  test("[SB-P04] A link named apart from its label fails the name check", async ({
    page,
    openSummaryBox,
  }) => {
    await openSummaryBox("default");
    await page
      .locator(links)
      .nth(4)
      .evaluate((link) => link.setAttribute("aria-label", "Supplies"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      '"Supplies" lacks "home"',
    );
  });
});
