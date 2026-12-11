import { describe } from "vitest";
import { test, expect } from "#components/usa-tooltip/browser.mjs";
import {
  expectFocusRingContrastOnEachTrigger,
  expectFocusRingOnEachTrigger,
  expectTooltipTextContrast,
} from "#components/usa-tooltip/assertions.mjs";

describe("default variant", () => {
  test("[TT-V01] Keyboard focus paints a visible ring on each trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectFocusRingOnEachTrigger(page, "default");
  });

  test("[TT-V02] Tooltip text has at least 4.5:1 contrast with its background", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectTooltipTextContrast(page, "default", "shown");
  });

  test("[TT-V03] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("default");
    await expectFocusRingContrastOnEachTrigger(page, "default");
  });
});

describe("utility variant", () => {
  test("[TT-V01] Keyboard focus paints a visible ring on each trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectFocusRingOnEachTrigger(page, "utility");
  });

  test("[TT-V02] Tooltip text has at least 4.5:1 contrast with its background", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectTooltipTextContrast(page, "utility", "shown");
  });

  test("[TT-V03] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("utility");
    await expectFocusRingContrastOnEachTrigger(page, "utility");
  });
});

describe("test pattern", () => {
  test("[TT-V01] Keyboard focus paints a visible ring on each trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectFocusRingOnEachTrigger(page, "test");
  });

  test("[TT-V02] Tooltip text has at least 4.5:1 contrast with its background", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("test");
    await expectTooltipTextContrast(page, "test", "shown");
  });

  /**
   * Scenario: Tab onto each trigger, the footer social links included, and
   * press Escape.
   * Expected: every focus ring contrasts 3:1 with the fill it borders and the
   * surface beyond it.
   */
  test(
    "[TT-V03] Focus rings have at least 3:1 contrast with adjacent colors",
    { tags: ["FT-SOCIAL-LINK-FOCUS-CONTRAST"] },
    async ({ page, openTooltip }) => {
      await openTooltip("test");
      await expectFocusRingContrastOnEachTrigger(page, "test");
    },
  );
});

describe("non-button test pattern", () => {
  test("[TT-V01] Keyboard focus paints a visible ring on each trigger", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectFocusRingOnEachTrigger(page, "non-button");
  });

  test("[TT-V02] Tooltip text has at least 4.5:1 contrast with its background", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectTooltipTextContrast(page, "non-button", "shown");
  });

  test("[TT-V03] Focus rings have at least 3:1 contrast with adjacent colors", async ({
    page,
    openTooltip,
  }) => {
    await openTooltip("non-button");
    await expectFocusRingContrastOnEachTrigger(page, "non-button");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default story's triggers lose their focus outline.
   * Expected: the focus ring check rejects the first focused trigger.
   */
  test(
    "[TT-V01] A trigger without a focus ring fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page.addStyleTag({
        content: ".usa-tooltip__trigger:focus { outline: none !important; }",
      });
      await expect(
        expectFocusRingOnEachTrigger(page, "default"),
      ).rejects.toThrow(/focus ring (width|style)/);
    },
  );

  /**
   * Scenario: the default story's tooltip text is painted dark gray on the
   * near-black tooltip background.
   * Expected: the text contrast check rejects the Show on top tooltip.
   */
  test(
    "[TT-V02] Dark text on the tooltip background fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page.addStyleTag({
        content: ".usa-tooltip__body { color: rgb(80, 80, 80) !important; }",
      });
      await expect(
        expectTooltipTextContrast(page, "default", "shown"),
      ).rejects.toThrow(/"Top" \(shown\) must contrast/);
    },
  );

  /**
   * Scenario: the default story's focus ring is painted near white.
   * Expected: the ring contrast check rejects the Show on top focus ring.
   */
  test(
    "[TT-V03] A near-white focus ring fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openTooltip }) => {
      await openTooltip("default");
      await page.addStyleTag({
        content:
          ".usa-tooltip__trigger:focus { outline-color: rgb(250, 250, 250) !important; }",
      });
      await expect(
        expectFocusRingContrastOnEachTrigger(page, "default"),
      ).rejects.toThrow(/Show on top \w+ focus ring/);
    },
  );
});
