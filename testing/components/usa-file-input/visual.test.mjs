import { describe } from "vitest";
import { test, expect } from "#components/usa-file-input/browser.mjs";
import {
  expectDisabledLightnessDifference,
  expectEachTextContrast,
  rgb,
  solidColors,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  expectRejectionNotColorAlone,
  expectRingContrast,
  expectTabPaintsFocusRing,
  groupOf,
  rejectPhoto,
} from "#components/usa-file-input/paint.mjs";
import {
  errorField,
  fieldLocator,
  multiple,
  photo,
  report,
  selectFiles,
  single,
  specific,
} from "#components/usa-file-input/files.mjs";

/**
 * Every text part the input shows in `state`: the label and hint, then the
 * instructions before a selection or the preview heading and file names after
 * one, and the type error or the error variant's message when shown.
 */
function textParts(page, field, state) {
  const group = groupOf(page, field);
  const parts = [page.locator(`label[for="${field.id}"]`)];
  if (field.hint) parts.push(group.locator(".usa-hint"));
  if (field.error) parts.push(group.locator(".usa-error-message"));
  if (state === "selected")
    parts.push(
      group.locator(".usa-file-input__preview-heading"),
      group.locator(".usa-file-input__preview-heading .usa-file-input__choose"),
      group.locator(".usa-file-input__preview"),
    );
  else
    parts.push(
      group.locator(".usa-file-input__drag-text"),
      group.locator(".usa-file-input__instructions .usa-file-input__choose"),
    );
  if (state === "rejected")
    parts.push(group.locator(".usa-file-input__accepted-files-message"));
  return parts;
}

async function expectAllTextContrast(page, field, state) {
  for (const part of textParts(page, field, state))
    await expectEachTextContrast(part, { state });
}

/**
 * A disabled input must differ from an enabled one by at least 3:1 in
 * lightness in its fill, its instructions or its border, measured with
 * relative luminance, which ignores hue.
 */
async function expectDisabledInputDiffersInLightness(page, openFileInput) {
  const surfaces = async () => {
    const root = page.locator(".usa-file-input");
    const target = root.locator(".usa-file-input__target");
    const { background } = await solidColors(target);
    return {
      fill: (await solidColors(root.locator(".usa-file-input__box"))).fill,
      text: (await solidColors(root.locator(".usa-file-input__instructions")))
        .foreground,
      border: rgb(
        await target.evaluate(
          (element) => getComputedStyle(element).borderTopColor,
        ),
      ).map((channel, index) => (index < 3 ? channel : 1)),
      background,
    };
  };
  await openFileInput();
  const { background: enabledPage, ...enabled } = await surfaces();
  await openFileInput("disabled");
  expect(await fieldLocator(page, single).isDisabled()).toBe(true);
  const { background: disabledPage, ...disabled } = await surfaces();
  expect(disabledPage).toEqual(enabledPage);
  expectDisabledLightnessDifference(enabled, disabled, {
    description: "Disabled and enabled file inputs",
  });
}

/**
 * In the consumer sticky header example, Tab brings the input into view below
 * the header, uncovered.
 */
async function expectFocusedInputClearOfStickyHeader(page) {
  await page.locator("#before-file-input").focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, single.id);
  await expectClearOfStickyHeader(fieldLocator(page, single));
}

/**
 * A transparent focus ring leaves no visible pixels. A ring in the page
 * background color is not invisible here: it paints over the drop target's
 * dashed border. `forced-color-adjust` keeps the ring transparent under forced
 * colors.
 */
const invisibleRing = `
  .usa-file-input__input { forced-color-adjust: none !important; }
  .usa-file-input__input:focus { outline-color: transparent !important; }
`;

/** Ids of the preview images still showing the animated loading spinner. */
const loadingPreviews = (page) =>
  page
    .locator(".usa-file-input__preview-image")
    .evaluateAll((images) =>
      images
        .filter(
          (image) =>
            image.classList.contains("is-loading") ||
            getComputedStyle(image).backgroundImage.includes("loader"),
        )
        .map(({ id }) => id),
    );

/**
 * Each preview image drops the loading spinner once its file is read, so
 * nothing keeps moving after the previews are built.
 */
async function expectSpinnersStop(page, field, files) {
  await selectFiles(page, field, files);
  expect(await page.locator(".usa-file-input__preview-image").count()).toBe(
    files.length,
  );
  await expect
    .poll(() => loadingPreviews(page), {
      message: "Previews still showing the loading spinner",
    })
    .toEqual([]);
}

describe("default variant", () => {
  test("[FI-V01] Keyboard focus paints a ring around the input", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectTabPaintsFocusRing(page, single);
  });

  /**
   * Scenario: the focused input's outline is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[FI-V01] A transparent focus ring fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await page.addStyleTag({
        content:
          ".usa-file-input__input:focus { outline-color: transparent !important; }",
      });
      await expect(expectTabPaintsFocusRing(page, single)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );

  test("[FI-V04] The label and instructions have at least 4.5:1 contrast before a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectAllTextContrast(page, single, "before a selection");
  });

  /**
   * Scenario: the "choose from folder" instruction is colored
   * rgb(170, 170, 170).
   * Expected: the text contrast check rejects the instruction.
   */
  test(
    "[FI-V04] A light gray instruction fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await page.addStyleTag({
        content:
          ".usa-file-input__choose { color: rgb(170, 170, 170) !important; }",
      });
      await expect(
        expectAllTextContrast(page, single, "before a selection"),
      ).rejects.toThrow(
        /"choose from folder" \(before a selection\) must contrast/,
      );
    },
  );

  test("[FI-V06] The focus ring has at least 3:1 contrast", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput();
    await expectRingContrast(page, single);
  });

  /**
   * Scenario: the focused input's outline is colored rgb(250, 250, 250).
   * Expected: the ring contrast check rejects the near-white ring.
   */
  test(
    "[FI-V06] A near-white focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput();
      await page.addStyleTag({
        content:
          ".usa-file-input__input:focus { outline-color: rgb(250, 250, 250) !important; }",
      });
      await expect(expectRingContrast(page, single)).rejects.toThrow(
        "file-input-single focus ring contrast",
      );
    },
  );

  /**
   * Scenario: emulate forced colors, then Tab to the input.
   * Expected: the focus ring paints on all four sides and contrasts at least
   * 3:1 with the page.
   */
  test(
    "[FI-V09] Forced colors paint the focus ring with at least 3:1 contrast",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFileInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFileInput();
      await expectForcedColorsApplied(page);
      await expectRingContrast(page, single);
    },
  );

  /**
   * Scenario: emulate forced colors and keep the input's focus ring
   * transparent with `forced-color-adjust: none`.
   * Expected: the focus paint check rejects the invisible ring.
   */
  test(
    "[FI-V09] A transparent ring in forced colors fails the focus paint check",
    { tags: ["WEBKIT-FORCED-COLORS", "control"] },
    async ({ page, openFileInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFileInput();
      await expectForcedColorsApplied(page);
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectTabPaintsFocusRing(page, single)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );
});

describe("multiple variant", () => {
  test("[FI-V02] Keyboard focus paints a ring around the input after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectTabPaintsFocusRing(page, multiple);
  });

  test("[FI-V04] The label, hint, preview heading and file names have at least 4.5:1 contrast after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectAllTextContrast(page, multiple, "selected");
  });

  test("[FI-V06] The focus ring has at least 3:1 contrast after a selection", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await selectFiles(page, multiple, [report, photo]);
    await expectRingContrast(page, multiple);
  });

  test("[FI-V12] Each preview drops its loading spinner once its file is read", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("multiple");
    await expectSpinnersStop(page, multiple, [report, photo]);
  });

  /**
   * Scenario: FileReader starts reading each file and never finishes, so
   * each preview keeps the loading spinner USWDS starts it with.
   * Expected: the spinner check rejects the previews still loading.
   */
  test(
    "[FI-V12] A preview left loading fails the spinner check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await page.addInitScript(() => {
        window.FileReader.prototype.readAsDataURL = function startOnly() {
          this.dispatchEvent(new window.ProgressEvent("loadstart"));
        };
      });
      await openFileInput("multiple");
      await expect(
        expectSpinnersStop(page, multiple, [report, photo]),
      ).rejects.toThrow("Previews still showing the loading spinner");
    },
  );
});

describe("specific variant", () => {
  test("[FI-V02] Keyboard focus paints a ring around the input after it rejects a file", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await rejectPhoto(page);
    await expectTabPaintsFocusRing(page, specific);
  });

  test("[FI-V05] The label, hint, instructions and type error have at least 4.5:1 contrast", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await rejectPhoto(page);
    await expectAllTextContrast(page, specific, "rejected");
  });

  /**
   * Scenario: the type error is colored rgb(255, 140, 140) and a file of the
   * wrong type is chosen.
   * Expected: the text contrast check rejects the type error.
   */
  test(
    "[FI-V05] A light red type error fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("specific");
      await page.addStyleTag({
        content:
          ".has-invalid-file .usa-file-input__accepted-files-message { color: rgb(255, 140, 140) !important; }",
      });
      await rejectPhoto(page);
      await expect(
        expectAllTextContrast(page, specific, "rejected"),
      ).rejects.toThrow(/not a valid file type\." \(rejected\) must contrast/);
    },
  );

  test("[FI-V06] The focus ring has at least 3:1 contrast after the input rejects a file", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await rejectPhoto(page);
    await expectRingContrast(page, specific);
  });

  test("[FI-V07] Rejecting a file adds bold error text, not only a border color", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("specific");
    await expectRejectionNotColorAlone(page);
  });

  /**
   * Scenario: the type error is hidden, so a rejection changes only the drop
   * target's border color.
   * Expected: the not-color-alone check rejects the rejection with no visible
   * text.
   */
  test(
    "[FI-V07] A rejection that changes only color fails the not-color-alone check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("specific");
      await page.addStyleTag({
        content:
          ".usa-file-input__accepted-files-message { display: none !important; }",
      });
      await expect(expectRejectionNotColorAlone(page)).rejects.toThrow(
        "The rejection must show its error as visible text",
      );
    },
  );

  /**
   * Scenario: emulate forced colors, then choose a file of the wrong type.
   * Expected: the rejection still adds visible bold error text.
   */
  test(
    "[FI-V10] Forced colors keep the rejection's bold error text",
    { tags: ["WEBKIT-FORCED-COLORS"] },
    async ({ page, openFileInput }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openFileInput("specific");
      await expectForcedColorsApplied(page);
      await expectRejectionNotColorAlone(page);
    },
  );
});

describe("error variant", () => {
  test("[FI-V05] The label, hint, error message and instructions have at least 4.5:1 contrast", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("error");
    await expectAllTextContrast(page, errorField, "error");
  });

  test("[FI-V06] The focus ring has at least 3:1 contrast in the error state", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("error");
    await expectRingContrast(page, errorField);
  });
});

describe("disabled variant", () => {
  /**
   * Scenario: read the drop target's fill, instruction color and border color
   * in the default story, then in the disabled story.
   * Expected: the disabled fill, instructions or border differ from the
   * enabled ones by at least 3:1 in lightness, so the unavailable state does
   * not rest on hue.
   */
  test(
    "[FI-V08] A disabled input differs from an enabled one by at least 3:1 in lightness",
    { tags: ["FI-DISABLED-COLOR-ONLY"] },
    async ({ page, openFileInput }) => {
      await expectDisabledInputDiffersInLightness(page, openFileInput);
    },
  );

  /**
   * Scenario: disabled inputs get the enabled white fill and ink
   * instructions.
   * Expected: the lightness check rejects the disabled input.
   */
  test(
    "[FI-V08] A disabled input styled like an enabled one fails the lightness check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent = `
            .usa-file-input--disabled .usa-file-input__box { background-color: rgb(255, 255, 255) !important; }
            .usa-file-input--disabled .usa-file-input__instructions { color: rgb(27, 27, 27) !important; }
          `;
          document.head.append(style);
        });
      });
      await expect(
        expectDisabledInputDiffersInLightness(page, openFileInput),
      ).rejects.toThrow(
        "Disabled and enabled file inputs must differ in lightness",
      );
    },
  );
});

describe("aria-disabled variant", () => {
  test("[FI-V03] Keyboard focus paints a ring around the aria-disabled input", async ({
    page,
    openFileInput,
  }) => {
    await openFileInput("aria-disabled");
    await expectTabPaintsFocusRing(page, single);
  });

  /**
   * Scenario: the aria-disabled input's focus ring is made transparent.
   * Expected: the focus paint check rejects a ring with no visible pixels.
   */
  test(
    "[FI-V03] A transparent ring on an aria-disabled input fails the focus paint check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await openFileInput("aria-disabled");
      await page.addStyleTag({ content: invisibleRing });
      await expect(expectTabPaintsFocusRing(page, single)).rejects.toThrow(
        "Keyboard focus must paint visible pixels",
      );
    },
  );
});

describe("consumer sticky header example", () => {
  test("[FI-V11] The focused input stays visible below the sticky header", async ({
    page,
    openFileInput,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openFileInput("default", { layout: "sticky" });
    await expectFocusedInputClearOfStickyHeader(page);
  });

  /**
   * Scenario: the sticky header gets a bottom padding of 70vh, so it covers
   * the input below it.
   * Expected: the sticky header check rejects the covered input.
   */
  test(
    "[FI-V11] A header tall enough to cover the input fails the sticky header check",
    { tags: ["control"] },
    async ({ page, openFileInput }) => {
      await page.setViewportSize(stickyViewport);
      await openFileInput("default", { layout: "sticky" });
      await page.addStyleTag({
        content: "#sticky-heading { padding-bottom: 70vh !important; }",
      });
      await expect(expectFocusedInputClearOfStickyHeader(page)).rejects.toThrow(
        "file-input-single must be visible and not covered by the sticky header",
      );
    },
  );
});
