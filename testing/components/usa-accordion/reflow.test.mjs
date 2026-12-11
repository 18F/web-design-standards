import { describe } from "vitest";
import { test, expect } from "#components/usa-accordion/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectOpenPanels } from "#components/usa-accordion/assertions.mjs";
import {
  expectAccordionFits,
  expectIconsClearOfText,
} from "#components/usa-accordion/fit.mjs";

/**
 * Scenario: at 320px, long titles on every button with the open panel shown,
 * then Enter opens the second panel.
 * Expected: titles wrap inside their buttons clear of the icon, panel text
 * fits, nothing needs horizontal scrolling and the keyboard still toggles.
 */
async function expectLongTitlesFitAndToggle(page) {
  await expectAccordionFits(page);
  await expectIconsClearOfText(page);
  await page.locator("#before-accordion").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectOpenPanels(page, [1]);
  await expectAccordionFits(page);
}

/**
 * Scenario: apply the criterion's line, paragraph, letter and word spacing.
 * Expected: button titles and panel text are not clipped or covered by the
 * icon, and Enter still opens the second panel.
 */
async function expectTextSpacingKeepsAccordionUsable(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectLongTitlesFitAndToggle(page);
}

describe("default variant", () => {
  test("[AC-R02] Text spacing keeps titles, panels and toggling usable", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectTextSpacingKeepsAccordionUsable(page);
  });
});

describe("icon-end variant", () => {
  test("[AC-R02] Text spacing keeps titles, panels and toggling usable", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectTextSpacingKeepsAccordionUsable(page);
  });
});

describe("consumer long title example", () => {
  test("[AC-R01] Long titles wrap clear of the icon at 320px", async ({
    page,
    openAccordion,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openAccordion("long-title");
    await expectLongTitlesFitAndToggle(page);
  });

  test("[AC-R02] Text spacing keeps long titles clear of the icon at 320px", async ({
    page,
    openAccordion,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openAccordion("long-title");
    await expectTextSpacingKeepsAccordionUsable(page);
  });

  /**
   * Scenario: at 320px, cap each long-title button at 3rem with its overflow
   * hidden, then apply text spacing.
   * Expected: the text spacing check rejects the clipped titles.
   */
  test(
    "[AC-R02] A title clipped under text spacing fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await page.setViewportSize(narrowViewport);
      await openAccordion("long-title");
      await page.addStyleTag({
        content:
          ".usa-accordion__button { max-height: 3rem !important; overflow: hidden !important; }",
      });
      await expect(expectTextSpacingKeepsAccordionUsable(page)).rejects.toThrow(
        /clipped/,
      );
    },
  );

  /**
   * Scenario: at 320px, keep each long title on one line.
   * Expected: the reflow check rejects the first title's text outside its
   * button.
   */
  test(
    "[AC-R01] A title that does not wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await page.setViewportSize(narrowViewport);
      await openAccordion("long-title");
      await page.addStyleTag({
        content: ".usa-accordion__button { white-space: nowrap !important; }",
      });
      await expect(expectLongTitlesFitAndToggle(page)).rejects.toThrow(
        /Text extends outside label 1/,
      );
    },
  );

  /**
   * Scenario: at 320px, remove the start padding that holds the icon.
   * Expected: the fit check rejects title text over the icon.
   */
  test(
    "[AC-R01] A title running under the icon fails the fit check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await page.setViewportSize(narrowViewport);
      await openAccordion("long-title");
      await page.addStyleTag({
        content:
          ".usa-accordion__button { padding-inline-start: 0 !important; }",
      });
      await expect(expectLongTitlesFitAndToggle(page)).rejects.toThrow(
        /must not overlap its icon/,
      );
    },
  );

  /**
   * Scenario: at 320px, shift the accordion 2rem past the start edge.
   * Expected: the viewport check rejects buttons that start outside the
   * viewport.
   */
  test(
    "[AC-R01] A button pushed past the viewport edge fails the viewport check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await page.setViewportSize(narrowViewport);
      await openAccordion("long-title");
      await page.addStyleTag({
        content: ".usa-accordion { margin-inline-start: -2rem !important; }",
      });
      await expect(expectLongTitlesFitAndToggle(page)).rejects.toThrow(
        /starts outside the viewport: it spans -\d+ to \d+px of 320px/,
      );
    },
  );
});

describe("consumer long title icon-end example", () => {
  test("[AC-R01] Long titles wrap clear of the icon at 320px", async ({
    page,
    openAccordion,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openAccordion("long-title-end");
    await expectLongTitlesFitAndToggle(page);
  });
});
