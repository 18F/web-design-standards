import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import {
  card,
  errorCard,
  typeValue,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";
import {
  expectAffixClearOfValue,
  expectGroupBoundaryContrast,
  expectRingAgainstPage,
} from "#components/usa-input-prefix-suffix/paint.mjs";

/**
 * Emulates forced colors, opens `variant` and expects the browser to replace
 * authored colors with system colors, so the checks that follow measure the
 * forced palette.
 */
async function openForced(page, openInputPrefixSuffix, variant) {
  await page.emulateMedia({ forcedColors: "active" });
  await openInputPrefixSuffix(variant);
  await expectForcedColorsApplied(page);
}

/**
 * A focus ring in the page background color. `forced-color-adjust` keeps
 * that color under forced colors.
 */
const invisibleRing = `
  .usa-input-group input { forced-color-adjust: none !important; }
  .usa-input-group input:focus { outline-color: rgb(255, 255, 255) !important; }
`;

/**
 * Scenario: emulate forced colors in the prefix story and check both group
 * borders, both focus rings and the prefix icon beside a typed card number.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "prefix variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[PS-V10] Forced colors keep each group border with at least 3:1 contrast", async ({
      page,
      openInputPrefixSuffix,
    }) => {
      await openForced(page, openInputPrefixSuffix, "prefix");
      await expectGroupBoundaryContrast(page, card);
      await expectGroupBoundaryContrast(page, errorCard);
    });

    test("[PS-V11] Forced colors keep a focus ring around each field with at least 3:1 contrast", async ({
      page,
      openInputPrefixSuffix,
    }) => {
      await openForced(page, openInputPrefixSuffix, "prefix");
      await expectRingAgainstPage(page, card);
      await expectRingAgainstPage(page, errorCard);
    });

    test("[PS-V12] Forced colors keep the prefix icon visible and clear of the typed text", async ({
      page,
      openInputPrefixSuffix,
    }) => {
      await openForced(page, openInputPrefixSuffix, "prefix");
      await typeValue(page, card);
      await expectAffixClearOfValue(page, card);
    });
  },
);

/**
 * Scenario: emulate forced colors in the suffix story and check the group
 * border, the focus ring and the suffix beside a typed weight.
 * Expected: each stays visible in system colors. WebKit ignores emulated
 * forced colors, so it has no forced palette to measure.
 */
describe(
  "suffix variant in forced colors",
  { tags: ["WEBKIT-FORCED-COLORS"] },
  () => {
    test("[PS-V10] Forced colors keep the group border with at least 3:1 contrast", async ({
      page,
      openInputPrefixSuffix,
    }) => {
      await openForced(page, openInputPrefixSuffix, "suffix");
      await expectGroupBoundaryContrast(page, weight);
    });

    test("[PS-V11] Forced colors keep a focus ring around the field with at least 3:1 contrast", async ({
      page,
      openInputPrefixSuffix,
    }) => {
      await openForced(page, openInputPrefixSuffix, "suffix");
      await expectRingAgainstPage(page, weight);
    });

    test("[PS-V12] Forced colors keep the suffix visible and clear of the typed text", async ({
      page,
      openInputPrefixSuffix,
    }) => {
      await openForced(page, openInputPrefixSuffix, "suffix");
      await typeValue(page, weight);
      await expectAffixClearOfValue(page, weight);
    });
  },
);

/**
 * Scenario: emulate forced colors and break a group border, a focus ring or
 * the prefix icon's place beside the typed text.
 * Expected: each forced colors check rejects its broken part. WebKit ignores
 * emulated forced colors, so these controls cannot bite there.
 */
describe("negative controls", { tags: ["WEBKIT-FORCED-COLORS"] }, () => {
  /**
   * Scenario: emulate forced colors and keep the weight group's border in the
   * page background color with `forced-color-adjust: none`.
   * Expected: the boundary check rejects the invisible border.
   */
  test(
    "[PS-V10] A background-colored group border in forced colors fails the boundary check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openForced(page, openInputPrefixSuffix, "suffix");
      await page.addStyleTag({
        content:
          ".usa-input-group { forced-color-adjust: none !important; border-color: rgb(255, 255, 255) !important; }",
      });
      await expect(expectGroupBoundaryContrast(page, weight)).rejects.toThrow(
        "edge of the boundary must contrast at least 3:1",
      );
    },
  );

  /**
   * Scenario: emulate forced colors and keep the weight field's focus ring in
   * the page background color with `forced-color-adjust: none`. The ring
   * still covers the dark group border, so it leaves a gap there.
   * Expected: the ring check rejects a ring at 1:1 against the page.
   */
  test(
    "[PS-V11] A background-colored ring in forced colors fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openForced(page, openInputPrefixSuffix, "suffix");
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectRingAgainstPage(page, weight)).rejects.toThrow(
        `${weight.id} focus ring contrast`,
      );
    },
  );

  /**
   * Scenario: emulate forced colors and move the prefix icon 32px to the
   * right, onto the start of the typed card number.
   * Expected: the affix check rejects the icon that overprints the typed
   * text.
   */
  test(
    "[PS-V12] A prefix icon over the typed text in forced colors fails the affix check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openForced(page, openInputPrefixSuffix, "prefix");
      await page.addStyleTag({ content: ".usa-input-prefix { left: 32px; }" });
      await typeValue(page, card);
      await expect(expectAffixClearOfValue(page, card)).rejects.toThrow(
        "The prefix icon must paint before the typed text",
      );
    },
  );
});
