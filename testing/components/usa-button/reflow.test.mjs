import { describe } from "vitest";
import { test, expect } from "#components/usa-button/browser.mjs";
import { narrowViewport, textSpacingCss } from "#support/layout.mjs";
import {
  allButtons,
  expectButtonsFit,
} from "#components/usa-button/assertions.mjs";

const longLabel = "Submit your application for a replacement card and continue";

/**
 * Scenario: at 320px, give every button a long label.
 * Expected: labels wrap inside their buttons with no clipping, overlap or
 * horizontal scrolling. The long label is a test-only content seed.
 */
async function expectLongLabelsFit(page) {
  await allButtons(page).evaluateAll((elements, text) => {
    for (const element of elements) element.firstChild.textContent = text;
  }, longLabel);
  await expectButtonsFit(page);
}

/**
 * Scenario: apply the text spacing overrides.
 * Expected: every label stays inside its button with no clipping or overlap.
 */
async function expectTextSpacingFits(page) {
  await page.addStyleTag({ content: textSpacingCss() });
  await expectButtonsFit(page);
}

describe("default variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("default");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await expectTextSpacingFits(page);
  });
});

describe("secondary variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("secondary");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("secondary");
    await expectTextSpacingFits(page);
  });
});

describe("accent-cool variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("accent-cool");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-cool");
    await expectTextSpacingFits(page);
  });
});

describe("accent-warm variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("accent-warm");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("accent-warm");
    await expectTextSpacingFits(page);
  });
});

describe("base variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("base");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("base");
    await expectTextSpacingFits(page);
  });
});

describe("outline variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("outline");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("outline");
    await expectTextSpacingFits(page);
  });
});

describe("outline-inverse variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("outline-inverse");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("outline-inverse");
    await expectTextSpacingFits(page);
  });
});

describe("big variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("big");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("big");
    await expectTextSpacingFits(page);
  });
});

describe("unstyled variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("unstyled");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("unstyled");
    await expectTextSpacingFits(page);
  });
});

describe("icon variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("icon");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("icon");
    await expectTextSpacingFits(page);
  });
});

describe("links variant", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("links");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("links");
    await expectTextSpacingFits(page);
  });
});

describe("consumer links outline-inverse example", () => {
  test("[BT-R01] Long labels fit at 320px", async ({ page, openButton }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("links-outline-inverse");
    await expectLongLabelsFit(page);
  });

  test("[BT-R02] Text spacing keeps labels readable", async ({
    page,
    openButton,
  }) => {
    await openButton("links-outline-inverse");
    await expectTextSpacingFits(page);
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
   * Scenario: at 320px, the default story's long labels get
   * `white-space: nowrap`.
   * Expected: the reflow check rejects labels that overflow their buttons.
   */
  test("[BT-R01] A label that cannot wrap fails the reflow check", async ({
    page,
    openButton,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("default");
    await page.addStyleTag({
      content: ".usa-button { white-space: nowrap !important; }",
    });
    await expect(expectLongLabelsFit(page)).rejects.toThrow();
  });

  /**
   * Scenario: at 320px, the default story's buttons are shifted 20rem right.
   * Expected: the viewport check rejects a button that ends outside the
   * viewport.
   */
  test("[BT-R01] A button clipped past the right edge fails the viewport check", async ({
    page,
    openButton,
  }) => {
    await page.setViewportSize(narrowViewport);
    await openButton("default");
    await page.addStyleTag({
      content: ".usa-button { transform: translateX(20rem); }",
    });
    await expect(expectLongLabelsFit(page)).rejects.toThrow(
      /ends outside the viewport: it spans \d+ to \d+px of 320px/,
    );
  });

  /**
   * Scenario: the default story's buttons get a fixed 5rem width that clips
   * their labels, then the text spacing overrides.
   * Expected: the text spacing check rejects the clipped text.
   */
  test("[BT-R02] A fixed button width that clips its label fails the text spacing check", async ({
    page,
    openButton,
  }) => {
    await openButton("default");
    await page.addStyleTag({
      content:
        ".usa-button { width: 5rem !important; white-space: nowrap !important; overflow: hidden !important; }",
    });
    await expect(expectTextSpacingFits(page)).rejects.toThrow(/Text/);
  });
});
