import { describe } from "vitest";
import { test, expect } from "#components/usa-tag/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  expectLongTagWraps,
  expectTagFits,
  expectWrappedTextUncovered,
} from "#components/usa-tag/fit.mjs";

/**
 * Opens the long tag of `variant` at 320px, optionally with the text spacing
 * style sheet applied.
 */
async function openLongTag(page, openTag, variant, { spacing = false } = {}) {
  await page.setViewportSize(narrowViewport);
  await openTag(variant, { long: "1" });
  if (spacing) await page.addStyleTag({ content: textSpacingCss() });
}

/**
 * How far the tag's second line background reaches up over its first, in px.
 */
const lineOverlap = (page) =>
  page.locator(".usa-tag").evaluate((tag) => {
    const [first, second] = tag.getClientRects();
    return first.bottom - second.top;
  });

describe("default variant", () => {
  /**
   * Scenario: 320px, the story's title with more words.
   * Expected: the tag wraps onto several lines, its text stays inside its
   * background and the viewport, and nothing scrolls horizontally.
   */
  test("[TG-R01] A long tag wraps inside the viewport at 320px", async ({
    page,
    openTag,
  }) => {
    await openLongTag(page, openTag, "default");
    await expectLongTagWraps(page);
  });

  /**
   * Scenario: the long tag gets `white-space: nowrap` at 320px.
   * Expected: the reflow check rejects tag text outside the viewport.
   */
  test(
    "[TG-R01] A long tag that cannot wrap fails the reflow check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openLongTag(page, openTag, "default");
      await page.addStyleTag({
        content: ".usa-tag { white-space: nowrap !important; }",
      });
      await expect(expectLongTagWraps(page)).rejects.toThrow(
        "outside the viewport",
      );
    },
  );

  /**
   * Scenario: the specified line, letter and word spacing on the story's
   * tag at 1280px.
   * Expected: the tag text is not clipped and stays inside its background.
   */
  test("[TG-R02] Text spacing keeps the tag text readable inside its background", async ({
    page,
    openTag,
  }) => {
    await openTag();
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTagFits(page);
  });

  /**
   * Scenario: the specified spacing on the long tag at 320px. The taller
   * lines leave a gap between the line backgrounds.
   * Expected: the tag wraps inside its background and the viewport, nothing
   * scrolls horizontally, and no line's background covers the text above.
   */
  test("[TG-R02] Text spacing keeps a long tag readable and wrapping at 320px", async ({
    page,
    openTag,
  }) => {
    await openLongTag(page, openTag, "default", { spacing: true });
    await expectLongTagWraps(page);
    await expectWrappedTextUncovered(page);
  });

  /**
   * Scenario: text spacing on the long tag at 320px, inside an example held
   * to one line's height that hides its overflow.
   * Expected: the text spacing check rejects the tag text the example clips.
   */
  test(
    "[TG-R02] A long tag in a fixed-height container fails the text spacing check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openLongTag(page, openTag, "default", { spacing: true });
      await page.addStyleTag({
        content:
          "#tag-example { height: 1.5em !important; overflow: hidden !important; }",
      });
      await expect(expectLongTagWraps(page)).rejects.toThrow(
        "Text is clipped by DIV",
      );
    },
  );

  /**
   * Scenario: the long tag at 320px, whose commas, semicolon, parentheses, Q
   * and Ç reach below the baseline.
   * Expected: each line's background leaves the text of the line above
   * uncovered, so every character keeps its shape.
   */
  test(
    "[TG-R03] Each line of a long tag leaves the text above it uncovered at 320px",
    { tags: ["TG-WRAPPED-TEXT-GLYPH"] },
    async ({ page, openTag }) => {
      await openLongTag(page, openTag, "default");
      await expectWrappedTextUncovered(page);
    },
  );

  /**
   * Scenario: text spacing on the long tag at 320px, which leaves a gap
   * between the line backgrounds, then 0.75em of top padding that reaches
   * each background up over the line above.
   * Expected: the uncovered text check rejects the covered text.
   */
  test(
    "[TG-R03] A long tag whose lines reach over the line above fails the uncovered text check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openLongTag(page, openTag, "default", { spacing: true });
      await page.addStyleTag({
        content: ".usa-tag { padding-top: 0.75em !important; }",
      });
      await expect(expectWrappedTextUncovered(page)).rejects.toThrow(
        "Tag text pixels covered by the next line's background",
      );
    },
  );
});

describe("big variant", () => {
  test("[TG-R01] A long tag wraps inside the viewport at 320px", async ({
    page,
    openTag,
  }) => {
    await openLongTag(page, openTag, "big");
    await expectLongTagWraps(page);
  });

  test("[TG-R02] Text spacing keeps the tag text readable inside its background", async ({
    page,
    openTag,
  }) => {
    await openTag("big");
    await page.addStyleTag({ content: textSpacingCss() });
    await expectTagFits(page);
  });

  test("[TG-R02] Text spacing keeps a long tag readable and wrapping at 320px", async ({
    page,
    openTag,
  }) => {
    await openLongTag(page, openTag, "big", { spacing: true });
    await expectLongTagWraps(page);
    await expectWrappedTextUncovered(page);
  });

  /**
   * Scenario: the long big tag at 320px, whose commas, semicolon,
   * parentheses, Q and Ç reach below the baseline.
   * Expected: each line's background leaves the text of the line above
   * uncovered, so every character keeps its shape.
   */
  test(
    "[TG-R03] Each line of a long tag leaves the text above it uncovered at 320px",
    { tags: ["TG-WRAPPED-TEXT-GLYPH"] },
    async ({ page, openTag }) => {
      await openLongTag(page, openTag, "big");
      await expectWrappedTextUncovered(page);
    },
  );

  /**
   * Scenario: the long big tag at 320px, whose line backgrounds overlap the
   * most, with words that have no descenders, so the overlap reaches no text.
   * Expected: the uncovered text check accepts it, since it measures covered
   * text, not overlapping backgrounds.
   */
  test(
    "[TG-R03] A long tag whose lines overlap below its text passes the uncovered text check",
    { tags: ["control"] },
    async ({ page, openTag }) => {
      await openLongTag(page, openTag, "big");
      await page.locator(".usa-tag").evaluate((tag) => {
        tag.textContent =
          "Info with a much longer label that keeps going across several lines on a narrow screen";
      });
      expect(
        await lineOverlap(page),
        "Line background overlap",
      ).toBeGreaterThan(3);
      await expectWrappedTextUncovered(page);
    },
  );
});
