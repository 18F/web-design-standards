import { describe } from "vitest";
import { test, expect } from "#components/usa-input-prefix-suffix/browser.mjs";
import {
  contrast,
  expectDisabledLightnessDifference,
  expectPaintContrast,
  expectTabPaintsFieldRing,
  expectTextContrast,
  nonTextContrastMinimum,
  paintedBorder,
  solidColors,
} from "#support/color.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  affix,
  before,
  card,
  errorCard,
  group,
  input,
  label,
  previousStop,
  typeValue,
  weight,
} from "#components/usa-input-prefix-suffix/fields.mjs";
import {
  expectAffixClearOfValue,
  expectRingContrast,
  textParts,
} from "#components/usa-input-prefix-suffix/paint.mjs";

/** Hides the prefix icon, so its paint can be told from what is behind it. */
const hidePrefixIcon =
  ".usa-input-prefix .usa-icon { visibility: hidden !important; }";

/** Tab paints a complete ring around `field`. */
const expectFocusRing = (page, field) =>
  expectTabPaintsFieldRing(page, field, { previous: previousStop(field) });

/** Tab to `field` must paint a ring with 3:1 against every adjacent color. */
const expectFieldRingContrast = (page, field) =>
  expectRingContrast(page, field, { previous: previousStop(field) });

/**
 * With a value typed into each field, every label, typed value and suffix of
 * `fields` has at least 4.5:1 contrast with its background.
 */
async function expectAllTextContrast(page, fields) {
  for (const field of fields) await typeValue(page, field);
  for (const field of fields)
    for (const part of textParts(page, field)) await expectTextContrast(part);
}

/** Each prefix icon of `fields` paints with at least 3:1 against the field. */
async function expectPrefixIconContrast(page, fields) {
  for (const field of fields)
    await expectPaintContrast(
      page,
      affix(page, field).locator(".usa-icon"),
      hidePrefixIcon,
      `The prefix icon of ${field.id}`,
    );
}

/**
 * The painted group border of `field`, which outlines the field and its affix
 * together, has at least 3:1 contrast with the page around it.
 */
async function expectGroupBorderContrast(page, field) {
  const { background } = await solidColors(group(page, field).locator(".."));
  const border = await paintedBorder(page, group(page, field));
  expect(
    contrast(border.color, background),
    `${field.id} group border contrast`,
  ).toBeGreaterThanOrEqual(nonTextContrastMinimum);
}

/** The field's fill and its group's painted border. */
const surfaces = async (page, field) => ({
  fill: (await solidColors(input(page, field))).fill,
  border: (await paintedBorder(page, group(page, field))).color,
});

/**
 * An unavailable field in `variant` must differ from the same field in
 * `enabledVariant` by at least 3:1 in lightness in its fill or its group
 * border, measured with relative luminance, which ignores hue.
 */
async function expectUnavailableFieldDiffersInLightness(
  page,
  openInputPrefixSuffix,
  { field, enabledVariant, variant },
) {
  await openInputPrefixSuffix(enabledVariant);
  const enabled = await surfaces(page, field);
  await openInputPrefixSuffix(variant);
  const disabled = await surfaces(page, field);
  expectDisabledLightnessDifference(enabled, disabled, {
    description: "Unavailable and available fields",
  });
}

/**
 * The field in its error state shows more than a red border: its label names
 * the error and its group border grows from 1px to 4px, each compared with
 * the same field outside the error state.
 */
async function expectErrorNotColorAlone(page) {
  const cues = async (field) => ({
    label: await label(page, field).innerText(),
    border: (await paintedBorder(page, group(page, field))).width,
  });
  const normal = await cues(card);
  const error = await cues(errorCard);
  expect(
    [normal.label, error.label],
    "The label must name the error state",
  ).toEqual([card.label, `${card.label} (Error)`]);
  expect(
    [normal.border, error.border],
    "The group border must thicken in the error state",
  ).toEqual([1, 4]);
}

/**
 * The affix stays clear of the typed value, then of a value typed on until it
 * overflows the field, so the field has scrolled its text under the edge the
 * affix sits on.
 */
async function expectAffixClearOfLongValue(page, field) {
  await typeValue(page, field);
  await expectAffixClearOfValue(page, field);
  await page.keyboard.type(field.value.repeat(4));
  expect(
    await input(page, field).evaluate(
      (element) => element.scrollWidth > element.clientWidth,
    ),
    "The typed text must overflow the field",
  ).toBe(true);
  await expectAffixClearOfValue(page, field);
}

/**
 * In the consumer sticky header example, Tab brings the field into view
 * below the header, and the header covers none of it.
 */
async function expectFocusedFieldClearOfStickyHeader(page) {
  await page.locator(`#${before}`).focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, card.id);
  await expectClearOfStickyHeader(input(page, card));
}

describe("prefix variant", () => {
  test("[PS-V01] Keyboard focus paints a focus ring around each field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectFocusRing(page, card);
    await expectFocusRing(page, errorCard);
  });

  test("[PS-V02] The focus ring on the card number field has at least 3:1 contrast", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectFieldRingContrast(page, card);
  });

  /**
   * Scenario: Tab from the card number field to the same field in its error
   * state, and sample the colors on both sides of the ring.
   * Expected: the ring has at least 3:1 contrast with the red error border
   * it touches and with the page outside it.
   */
  test(
    "[PS-V02] The focus ring on the field in its error state has at least 3:1 contrast",
    { tags: ["PS-ERROR-FIELD-FOCUS-CONTRAST"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await expectFieldRingContrast(page, errorCard);
    },
  );

  test("[PS-V03] Each label and typed number has at least 4.5:1 contrast", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectAllTextContrast(page, [card, errorCard]);
  });

  test("[PS-V04] Each prefix icon has at least 3:1 contrast", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectPrefixIconContrast(page, [card, errorCard]);
  });

  test("[PS-V05] Each group border has at least 3:1 contrast", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectGroupBorderContrast(page, card);
    await expectGroupBorderContrast(page, errorCard);
  });

  test("[PS-V07] The error state shows in the label and a thicker border, not color alone", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectErrorNotColorAlone(page);
  });

  test("[PS-V08] The prefix icon stays clear of the typed text, even text longer than the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix");
    await expectAffixClearOfLongValue(page, card);
  });
});

describe("disabled prefix variant", () => {
  /**
   * Scenario: read the card number field's fill and painted group border in
   * the prefix story, then in the disabled prefix story.
   * Expected: the disabled fill or border differs from the enabled one by at
   * least 3:1 in lightness, so the unavailable state does not rest on a
   * slight shade.
   */
  test(
    "[PS-V06] The disabled field differs from an enabled one by at least 3:1 in lightness",
    { tags: ["PS-DISABLED-COLOR-ONLY"] },
    async ({ page, openInputPrefixSuffix }) => {
      await expectUnavailableFieldDiffersInLightness(
        page,
        openInputPrefixSuffix,
        { field: card, enabledVariant: "prefix", variant: "prefix-disabled" },
      );
    },
  );
});

describe("aria-disabled prefix variant", () => {
  test("[PS-V01] Keyboard focus paints a focus ring around the aria-disabled field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("prefix-aria-disabled");
    await expectFocusRing(page, card);
  });

  /**
   * Scenario: read the card number field's fill and painted group border in
   * the prefix story, then in the aria-disabled prefix story.
   * Expected: the aria-disabled fill or border differs from the enabled one
   * by at least 3:1 in lightness.
   */
  test(
    "[PS-V06] The aria-disabled field differs from an enabled one by at least 3:1 in lightness",
    { tags: ["PS-DISABLED-COLOR-ONLY"] },
    async ({ page, openInputPrefixSuffix }) => {
      await expectUnavailableFieldDiffersInLightness(
        page,
        openInputPrefixSuffix,
        {
          field: card,
          enabledVariant: "prefix",
          variant: "prefix-aria-disabled",
        },
      );
    },
  );
});

describe("suffix variant", () => {
  test("[PS-V01] Keyboard focus paints a focus ring around the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectFocusRing(page, weight);
  });

  test("[PS-V02] The focus ring has at least 3:1 contrast", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectFieldRingContrast(page, weight);
  });

  test("[PS-V03] The label, typed weight and suffix have at least 4.5:1 contrast", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectAllTextContrast(page, [weight]);
  });

  test("[PS-V05] The group border has at least 3:1 contrast", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectGroupBorderContrast(page, weight);
  });

  test("[PS-V08] The suffix stays clear of the typed text, even text longer than the field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix");
    await expectAffixClearOfLongValue(page, weight);
  });
});

describe("disabled suffix variant", () => {
  /**
   * Scenario: read the weight field's fill and painted group border in the
   * suffix story, then in the disabled suffix story.
   * Expected: the disabled fill or border differs from the enabled one by at
   * least 3:1 in lightness.
   */
  test(
    "[PS-V06] The disabled field differs from an enabled one by at least 3:1 in lightness",
    { tags: ["PS-DISABLED-COLOR-ONLY"] },
    async ({ page, openInputPrefixSuffix }) => {
      await expectUnavailableFieldDiffersInLightness(
        page,
        openInputPrefixSuffix,
        { field: weight, enabledVariant: "suffix", variant: "suffix-disabled" },
      );
    },
  );
});

describe("aria-disabled suffix variant", () => {
  test("[PS-V01] Keyboard focus paints a focus ring around the aria-disabled field", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await openInputPrefixSuffix("suffix-aria-disabled");
    await expectFocusRing(page, weight);
  });

  /**
   * Scenario: read the weight field's fill and painted group border in the
   * suffix story, then in the aria-disabled suffix story.
   * Expected: the aria-disabled fill or border differs from the enabled one
   * by at least 3:1 in lightness.
   */
  test(
    "[PS-V06] The aria-disabled field differs from an enabled one by at least 3:1 in lightness",
    { tags: ["PS-DISABLED-COLOR-ONLY"] },
    async ({ page, openInputPrefixSuffix }) => {
      await expectUnavailableFieldDiffersInLightness(
        page,
        openInputPrefixSuffix,
        {
          field: weight,
          enabledVariant: "suffix",
          variant: "suffix-aria-disabled",
        },
      );
    },
  );
});

describe("consumer sticky header example", () => {
  test("[PS-V09] The focused field stays visible below the sticky header", async ({
    page,
    openInputPrefixSuffix,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openInputPrefixSuffix("prefix", { layout: "sticky" });
    await expectFocusedFieldClearOfStickyHeader(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the focused weight field's outline is made transparent. The
   * suffix is hidden too, since Linux Chromium switches its text from
   * subpixel to grayscale antialiasing when the field takes focus, which
   * whitens a few dozen glyph-edge pixels that are not a ring.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[PS-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content: `.usa-input-group input:focus { outline-color: transparent !important; }
          .usa-input-suffix { visibility: hidden !important; }`,
      });
      await expect(expectFocusRing(page, weight)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  /**
   * Scenario: the weight field's focus ring is painted light gray,
   * rgb(170, 170, 170), against the white page.
   * Expected: the ring contrast check rejects the ring at 2.32:1.
   */
  test(
    "[PS-V02] A light gray focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content:
          ".usa-input-group input:focus { outline-color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectFieldRingContrast(page, weight)).rejects.toThrow(
        "The focus ring rgb(170, 170, 170) must contrast at least 3:1",
      );
    },
  );

  /**
   * Scenario: the suffix is colored rgb(170, 170, 170).
   * Expected: the text contrast check rejects the suffix.
   */
  test(
    "[PS-V03] A light gray suffix fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content: ".usa-input-suffix { color: rgb(170, 170, 170) !important; }",
      });
      await expect(expectAllTextContrast(page, [weight])).rejects.toThrow(
        '"lbs." must contrast at least 4.5:1',
      );
    },
  );

  /**
   * Scenario: the prefix icons are colored rgb(200, 200, 200).
   * Expected: the icon contrast check rejects the faint icon.
   */
  test(
    "[PS-V04] A pale prefix icon fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await page.addStyleTag({
        content: ".usa-input-prefix { color: rgb(200, 200, 200) !important; }",
      });
      await expect(
        expectPrefixIconContrast(page, [card, errorCard]),
      ).rejects.toThrow(`The prefix icon of ${card.id} contrast`);
    },
  );

  /**
   * Scenario: the weight group's border is colored rgb(200, 200, 200).
   * Expected: the border contrast check rejects the pale border.
   */
  test(
    "[PS-V05] A pale group border fails the border contrast check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content:
          ".usa-input-group { border-color: rgb(200, 200, 200) !important; }",
      });
      await expect(expectGroupBorderContrast(page, weight)).rejects.toThrow(
        `${weight.id} group border contrast`,
      );
    },
  );

  /**
   * Scenario: unavailable weight fields get the enabled white fill.
   * Expected: the lightness check rejects the disabled field.
   */
  test(
    "[PS-V06] A disabled field styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent =
            ".usa-input-group input:disabled { background-color: rgb(255, 255, 255) !important; }";
          document.head.append(style);
        });
      });
      await expect(
        expectUnavailableFieldDiffersInLightness(page, openInputPrefixSuffix, {
          field: weight,
          enabledVariant: "suffix",
          variant: "suffix-disabled",
        }),
      ).rejects.toThrow("Unavailable and available fields must differ");
    },
  );

  /**
   * Scenario: the error group's border is held to 1px, so only its red color
   * marks the error.
   * Expected: the error state check rejects a border that does not thicken.
   */
  test(
    "[PS-V07] An error border as thin as the default fails the error state check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await page.addStyleTag({
        content: ".usa-input-group--error { border-width: 1px !important; }",
      });
      await expect(expectErrorNotColorAlone(page)).rejects.toThrow(
        "The group border must thicken in the error state",
      );
    },
  );

  /**
   * Scenario: the weight field loses the right padding that keeps typed text
   * out from under the suffix, and a long weight is typed.
   * Expected: the affix check rejects the suffix that overprints the typed
   * text.
   */
  test(
    "[PS-V08] A suffix field without right padding fails the affix check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("suffix");
      await page.addStyleTag({
        content: ".usa-input-group input { padding-right: 0 !important; }",
      });
      await expect(expectAffixClearOfLongValue(page, weight)).rejects.toThrow(
        "The suffix must paint after the typed text",
      );
    },
  );

  /**
   * Scenario: the sticky header gets a bottom padding of 70vh, so it covers
   * the field below it.
   * Expected: the sticky header check rejects the covered field.
   */
  test(
    "[PS-V09] A header tall enough to cover the field fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await page.setViewportSize(stickyViewport);
      await openInputPrefixSuffix("prefix", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 70vh !important; }",
      });
      await expect(expectFocusedFieldClearOfStickyHeader(page)).rejects.toThrow(
        `${card.id} must be visible and not covered by the sticky header`,
      );
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: the error group's border is painted near-black,
   * rgb(27, 27, 27), so the blue ring touches a border 5.4:1 away from it
   * instead of the red one.
   * Expected: the ring contrast check accepts the ring, so its rejection of
   * the shipped error border is not a measuring fault.
   */
  test(
    "[PS-V02] A ring beside a near-black error border passes the ring contrast check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await openInputPrefixSuffix("prefix");
      await page.addStyleTag({
        content:
          ".usa-input-group--error { border-color: rgb(27, 27, 27) !important; }",
      });
      await expectFieldRingContrast(page, errorCard);
    },
  );

  /**
   * Scenario: unavailable weight fields get a dark gray rgb(117, 117, 117)
   * fill.
   * Expected: the lightness check accepts a fill 4.6:1 away from the enabled
   * white, so its rejection of the shipped fill is not a measuring fault.
   */
  test(
    "[PS-V06] A disabled field with a dark gray fill passes the lightness check",
    { tags: ["control"] },
    async ({ page, openInputPrefixSuffix }) => {
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent =
            ".usa-input-group input:disabled { background-color: rgb(117, 117, 117) !important; }";
          document.head.append(style);
        });
      });
      await expectUnavailableFieldDiffersInLightness(
        page,
        openInputPrefixSuffix,
        { field: weight, enabledVariant: "suffix", variant: "suffix-disabled" },
      );
    },
  );
});
