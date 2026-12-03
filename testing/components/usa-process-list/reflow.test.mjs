import { describe } from "vitest";
import { test, expect } from "#components/usa-process-list/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import { expectStepsReadable } from "#components/usa-process-list/assertions.mjs";
import {
  expectCirclesClearOfText,
  expectStepsFit,
  lengthenTitles,
} from "#components/usa-process-list/fit.mjs";
import { expectNumbersPainted } from "#components/usa-process-list/paint.mjs";

describe("default variant", () => {
  /**
   * Scenario: 320px, every step title lengthened to several lines.
   * Expected: titles, descriptions and the nested list wrap without clipping
   * or overlap, each number stays painted in its circle clear of the text and
   * nothing scrolls horizontally.
   */
  test("[PL-R01] Long steps wrap with their numbers visible at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await lengthenTitles(page);
    await expectStepsReadable(page);
  });

  /**
   * Scenario: the specified line, paragraph, letter and word spacing on long
   * titles at 320px.
   * Expected: titles, descriptions and the nested list neither clip nor
   * overlap, within a step or across steps, and every number stays painted
   * in its circle clear of the text.
   */
  test("[PL-R02] Text spacing keeps long steps readable with their numbers visible at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await lengthenTitles(page);
    await expectStepsReadable(page);
  });

  test("[PL-R02] Text spacing keeps steps readable with their numbers visible at 1280px", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectStepsReadable(page);
  });
});

describe("custom-sizing variant", () => {
  test("[PL-R01] Long steps wrap with their numbers visible at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("custom-sizing");
    await lengthenTitles(page);
    await expectStepsReadable(page);
  });

  test("[PL-R02] Text spacing keeps long steps readable with their numbers visible at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("custom-sizing");
    await page.addStyleTag({ content: textSpacingCss() });
    await lengthenTitles(page);
    await expectStepsReadable(page);
  });

  test("[PL-R02] Text spacing keeps steps readable with their numbers visible at 1280px", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectStepsReadable(page);
  });
});

describe("no-text variant", () => {
  test("[PL-R01] Long step titles wrap with their numbers visible at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("no-text");
    await lengthenTitles(page);
    await expectStepsReadable(page);
  });

  test("[PL-R02] Text spacing keeps long step titles readable with their numbers visible at 320px", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("no-text");
    await page.addStyleTag({ content: textSpacingCss() });
    await lengthenTitles(page);
    await expectStepsReadable(page);
  });

  test("[PL-R02] Text spacing keeps step titles readable with their numbers visible at 1280px", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("no-text");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectStepsReadable(page);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story at 320px with one detail broken, as each control
 * describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the lengthened default titles get `white-space: nowrap` at
   * 320px.
   * Expected: the reflow check rejects title text outside the viewport.
   */
  test("[PL-R01] A step title that cannot wrap fails the reflow check", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await lengthenTitles(page);
    await page.addStyleTag({
      content: ".usa-process-list__heading { white-space: nowrap !important; }",
    });
    await expect(expectStepsFit(page)).rejects.toThrow("outside the viewport");
  });

  /**
   * Scenario: the default circles move 2.5rem right at 320px, onto the start
   * of each title.
   * Expected: the circle check rejects a circle painted over text.
   */
  test("[PL-R01] A number circle over its title fails the circle check", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await page.addStyleTag({
      content: ".usa-process-list__item::before { left: 2.5rem !important; }",
    });
    await expect(expectCirclesClearOfText(page)).rejects.toThrow(
      "Step 1 circle overlaps text",
    );
  });

  /**
   * Scenario: the list hides its overflow and the default circles move 1rem
   * left at 320px, past the list's padding edge.
   * Expected: the circle check rejects circles cut off by the list.
   */
  test("[PL-R01] A number circle clipped by its list fails the circle check", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await page.addStyleTag({
      content:
        ".usa-process-list { overflow: hidden !important; } .usa-process-list__item::before { left: -1rem !important; }",
    });
    await expect(expectCirclesClearOfText(page)).rejects.toThrow(
      "Step 1 circle is cut off by OL",
    );
  });

  /**
   * Scenario: the default numbers are transparent at 320px, so the circles
   * show no number.
   * Expected: the number painting check rejects circles without ink.
   */
  test("[PL-R01] A circle without a visible number fails the number painting check", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await page.addStyleTag({
      content:
        ".usa-process-list__item::before { color: transparent !important; }",
    });
    await expect(expectNumbersPainted(page)).rejects.toThrow(
      "Step 1 number is not painted inside its circle",
    );
  });

  /**
   * Scenario: text spacing on long default titles whose steps are held to a
   * 3em height with hidden overflow at 320px.
   * Expected: the text spacing check rejects the clipped step text.
   */
  test("[PL-R02] A fixed-height step fails the text spacing check", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await page.addStyleTag({
      content: `${textSpacingCss()} .usa-process-list > li { height: 3em !important; overflow: hidden !important; }`,
    });
    await lengthenTitles(page);
    await expect(expectStepsFit(page)).rejects.toThrow(/clipped/);
  });

  /**
   * Scenario: text spacing on long default titles held to a 1em height with
   * visible overflow at 320px, so each title's lines run down over its
   * description.
   * Expected: the text spacing check rejects a title overlapping its own
   * step's description.
   */
  test("[PL-R02] A title running over its description fails the text spacing check", async ({
    page,
    openProcessList,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openProcessList("default");
    await page.addStyleTag({
      content: `${textSpacingCss()} .usa-process-list__heading { height: 1em !important; }`,
    });
    await lengthenTitles(page);
    await expect(expectStepsFit(page)).rejects.toThrow(
      "Text overlaps: Start a process",
    );
  });
});
