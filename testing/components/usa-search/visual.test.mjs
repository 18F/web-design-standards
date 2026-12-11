import { describe } from "vitest";
import { test, expect } from "#components/usa-search/browser.mjs";
import {
  expectFocusRingContrastOnFocused,
  expectTextContrast,
} from "#support/color.mjs";
import { fontsSettled } from "#support/isolation.mjs";
import {
  field,
  layoutWidths,
  submit,
  tabFromBefore,
  typeQuery,
  viewportAt,
} from "#components/usa-search/assertions.mjs";
import {
  expectBoundaries,
  expectFocusPaintedAtLayoutWidths,
  expectIconContrast,
  hideIcon,
} from "#components/usa-search/paint.mjs";

/**
 * Scenario: at each layout width, Tab onto the field and then the button,
 * sampling the colors just inside and just outside each ring.
 * Expected: each ring contrasts at least 3:1 with both.
 */
async function expectRingContrast(page) {
  for (const width of layoutWidths) {
    await page.setViewportSize(viewportAt(width));
    for (const steps of [1, 2]) {
      await tabFromBefore(page, steps);
      await fontsSettled(page);
      await expectFocusRingContrastOnFocused(page);
    }
  }
}

/**
 * Scenario: read the button text idle, hovered and held down with the mouse.
 * Expected: it contrasts at least 4.5:1 with the button in each state.
 */
async function expectButtonTextContrast(page) {
  const text = page.locator(".usa-search__submit-text");
  await expectTextContrast(text);
  await submit(page).hover();
  await expectTextContrast(text, { state: "hovered" });
  await page.mouse.down();
  try {
    await expectTextContrast(text, { state: "pressed" });
  } finally {
    await page.mouse.up();
  }
}

/**
 * Scenario: type a query into the field and read it.
 * Expected: the typed text contrasts at least 4.5:1 with the field.
 */
async function expectTypedTextContrast(page) {
  await typeQuery(page);
  await fontsSettled(page);
  await expectTextContrast(field(page));
}

describe("default variant", () => {
  /**
   * Scenario: at 320px, 768px and 1280px, Tab onto the field, comparing a
   * screenshot taken before focus arrived with one after.
   * Expected: the field paints its focus ring color on all four sides, its
   * right edge not covered by the button.
   */
  test(
    "[SR-V01] Keyboard focus paints a ring on the field at 320px, 768px and 1280px",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await expectFocusPaintedAtLayoutWidths(page, 1);
    },
  );

  test("[SR-V01] Keyboard focus paints a ring on the button at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectFocusPaintedAtLayoutWidths(page, 2);
  });

  test("[SR-V02] The field and button focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectRingContrast(page);
  });

  test("[SR-V03] Button text has at least 4.5:1 contrast idle, hovered and pressed", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectButtonTextContrast(page);
  });

  test("[SR-V04] Typed text has at least 4.5:1 contrast with the field", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectTypedTextContrast(page);
  });

  test("[SR-V05] The search icon has at least 3:1 contrast with the button at 320px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectIconContrast(page, "default", hideIcon);
  });

  test("[SR-V06] The field border and the button have at least 3:1 contrast with the page", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectBoundaries(page);
  });
});

describe("big variant", () => {
  /**
   * Scenario: at 320px, 768px and 1280px, Tab onto the field, comparing a
   * screenshot taken before focus arrived with one after.
   * Expected: the field paints its focus ring color on all four sides, its
   * right edge not covered by the button.
   */
  test(
    "[SR-V01] Keyboard focus paints a ring on the field at 320px, 768px and 1280px",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
    async ({ page, openSearch }) => {
      await openSearch("big");
      await expectFocusPaintedAtLayoutWidths(page, 1);
    },
  );

  test("[SR-V01] Keyboard focus paints a ring on the button at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectFocusPaintedAtLayoutWidths(page, 2);
  });

  test("[SR-V02] The field and button focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectRingContrast(page);
  });

  test("[SR-V03] Button text has at least 4.5:1 contrast idle, hovered and pressed", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectButtonTextContrast(page);
  });

  test("[SR-V04] Typed text has at least 4.5:1 contrast with the field", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectTypedTextContrast(page);
  });

  test("[SR-V05] The search icon has at least 3:1 contrast with the button at 320px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectIconContrast(page, "big", hideIcon);
  });

  test("[SR-V06] The field border and the button have at least 3:1 contrast with the page", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectBoundaries(page);
  });
});

describe("small variant", () => {
  /**
   * Scenario: at 320px, 768px and 1280px, Tab onto the field, comparing a
   * screenshot taken before focus arrived with one after.
   * Expected: the field paints its focus ring color on all four sides, its
   * right edge not covered by the button.
   */
  test(
    "[SR-V01] Keyboard focus paints a ring on the field at 320px, 768px and 1280px",
    { tags: ["SR-SEARCH-FIELD-FOCUS-OBSCURED"] },
    async ({ page, openSearch }) => {
      await openSearch("small");
      await expectFocusPaintedAtLayoutWidths(page, 1);
    },
  );

  test("[SR-V01] Keyboard focus paints a ring on the button at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectFocusPaintedAtLayoutWidths(page, 2);
  });

  test("[SR-V02] The field and button focus rings have at least 3:1 contrast with their surroundings", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectRingContrast(page);
  });

  test("[SR-V04] Typed text has at least 4.5:1 contrast with the field", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectTypedTextContrast(page);
  });

  test("[SR-V05] The search icon has at least 3:1 contrast with the button at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectIconContrast(page, "small", hideIcon);
  });

  test("[SR-V06] The field border and the button have at least 3:1 contrast with the page", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectBoundaries(page);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the button's outline is removed.
   * Expected: the focus ring check rejects the button at the first width.
   */
  test(
    "[SR-V01] A button without an outline fails the focus ring check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search button:focus { outline: none !important; }",
      });
      await expect(expectFocusPaintedAtLayoutWidths(page, 2)).rejects.toThrow(
        /Outline style on button "Search"/,
      );
    },
  );

  /**
   * Scenario: the button's focus ring turns white, the color of the page
   * around it.
   * Expected: the ring contrast check rejects the white ring.
   */
  test(
    "[SR-V02] A ring in the page's color fails the ring contrast check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search button:focus { outline-color: #fff !important; }",
      });
      await expect(expectRingContrast(page)).rejects.toThrow(
        /Focus ring contrast with the color \w+ button "Search"/,
      );
    },
  );

  /**
   * Scenario: the button text takes a blue close to the button's own.
   * Expected: the text contrast check rejects the idle text.
   */
  test(
    "[SR-V03] Button text close to the button's color fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search__submit-text { color: #2378c3 !important; }",
      });
      await expect(expectButtonTextContrast(page)).rejects.toThrow(
        /"Search" must contrast at least 4.5:1/,
      );
    },
  );

  /**
   * Scenario: the field's text turns almost white, like the field.
   * Expected: the text contrast check rejects the typed query.
   */
  test(
    "[SR-V04] Typed text in the field's color fails the text contrast check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search input { color: #f0f0f0 !important; }",
      });
      await expect(expectTypedTextContrast(page)).rejects.toThrow(
        /"tax forms" must contrast at least 4.5:1/,
      );
    },
  );

  /**
   * Scenario: the small button's icon fades to a fifth of its opacity,
   * close to the button's blue.
   * Expected: the icon contrast check rejects the icon at 320px.
   */
  test(
    "[SR-V05] A faded icon fails the icon contrast check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("small");
      await page.addStyleTag({
        content: ".usa-search__submit-icon { opacity: 0.2 !important; }",
      });
      await expect(expectIconContrast(page, "small", hideIcon)).rejects.toThrow(
        /Search icon at 320px contrast/,
      );
    },
  );

  /**
   * Scenario: the field's border turns the page's white.
   * Expected: the boundary check rejects the field border.
   */
  test(
    "[SR-V06] A field border in the page's color fails the boundary check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search input { border-color: #fff !important; }",
      });
      await expect(expectBoundaries(page)).rejects.toThrow(
        /border rgb\(255, 255, 255\) must contrast at least 3:1/,
      );
    },
  );

  /**
   * Scenario: the button's fill turns the page's white.
   * Expected: the boundary check rejects the button's edges.
   */
  test(
    "[SR-V06] A button in the page's color fails the boundary check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search button { background-color: #fff !important; }",
      });
      await expect(expectBoundaries(page)).rejects.toThrow(
        /Search button \w+ boundary/,
      );
    },
  );
});
