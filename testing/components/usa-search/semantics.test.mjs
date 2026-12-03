import { describe } from "vitest";
import { test, expect } from "#components/usa-search/browser.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  expectButtonNamedOnce,
  field,
  layoutWidths,
  stories,
  submit,
  viewportAt,
} from "#components/usa-search/assertions.mjs";

/**
 * Scenario: find the region the story's section names and the search
 * landmarks on the page.
 * Expected: the page holds one search landmark, inside that region, and it
 * contains the search box and the button.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/search.html
 */
async function expectSearchLandmarkInRegion(page, variant) {
  const region = page.getByRole("region", {
    name: stories[variant].region,
    exact: true,
  });
  expect(await region.count(), "Regions named by the section").toBe(1);
  expect(await page.getByRole("search").count(), "Search landmarks").toBe(1);
  const search = region.getByRole("search");
  expect(await search.count(), "Search landmarks in the region").toBe(1);
  expect(
    await search.getByRole("searchbox").count(),
    "Search boxes in the landmark",
  ).toBe(1);
  expect(
    await search.getByRole("button").count(),
    "Buttons in the landmark",
  ).toBe(1);
}

/**
 * Scenario: inspect the field's role and accessible name, and the labels the
 * browser associates with it.
 * Expected: one search box named exactly by the story's word, and that word
 * is the text of the one label tied to the field.
 */
async function expectFieldNamedByLabel(page, variant) {
  const { label } = stories[variant];
  expect(
    await page.getByRole("searchbox", { name: label, exact: true }).count(),
    `Search boxes named "${label}"`,
  ).toBe(1);
  expect(
    await field(page).evaluate((input) =>
      [...input.labels].map((element) => element.textContent),
    ),
    "Label text tied to the field",
  ).toHaveLength(1);
  expect(
    normalizeSpace(
      await field(page).evaluate((input) => input.labels[0].textContent),
    ),
    "Label text",
  ).toBe(label);
}

/**
 * Scenario: at each layout width, find which of the button's text and icon
 * paints, and where the button sits beside the field.
 * Expected: exactly one of them paints and it carries the field's label,
 * the word as text or the search icon whose alt is that word, on a button
 * that touches the field's right edge on the same line.
 * Source: https://www.w3.org/WAI/WCAG22/Techniques/general/G167
 */
async function expectLabelShownBesideField(page, variant) {
  const { label } = stories[variant];
  for (const width of layoutWidths) {
    await page.setViewportSize(viewportAt(width));
    const shown = await submit(page).evaluate((button) => {
      const painted = (element) =>
        Boolean(element) &&
        element.checkVisibility({
          visibilityProperty: true,
          opacityProperty: true,
        }) &&
        element.getBoundingClientRect().width > 0;
      const text = button.querySelector(".usa-search__submit-text");
      const icon = button.querySelector("img");
      return [
        painted(text) && `text ${text.textContent.trim()}`,
        painted(icon) && icon.naturalWidth > 0 && `icon ${icon.alt}`,
      ].filter(Boolean);
    });
    expect(shown, `Label shown on the button at ${width}px`).toSatisfy(
      (labels) =>
        labels.length === 1 &&
        [`text ${label}`, `icon ${label}`].includes(labels[0]),
    );
    const fieldBox = await field(page).boundingBox();
    const buttonBox = await submit(page).boundingBox();
    expect(
      {
        gap: Math.round(buttonBox.x - (fieldBox.x + fieldBox.width)),
        top: Math.round(buttonBox.y - fieldBox.y),
      },
      `Button offset from the field's right edge at ${width}px`,
    ).toEqual({ gap: 0, top: 0 });
  }
}

/**
 * Scenario: emulate forced colors, confirm the browser substitutes system
 * colors, then count the buttons named by the story's word at each layout
 * width.
 * Expected: exactly one at every width, as without forced colors.
 */
async function expectForcedButtonNamedOnce(page, openSearch, variant) {
  await page.emulateMedia({ forcedColors: "active" });
  await openSearch(variant);
  await expectForcedColorsApplied(page);
  await expectButtonNamedOnce(page, variant);
}

describe("default variant", () => {
  test("[SR-S01] The form is a search landmark inside the region its section names", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectSearchLandmarkInRegion(page, "default");
  });

  test("[SR-S02] The field is a search box named by its label", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectFieldNamedByLabel(page, "default");
  });

  test("[SR-S03] The button is named once at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectButtonNamedOnce(page, "default");
  });

  /**
   * Scenario: emulate forced colors on the default story and count the buttons
   * named by its word at 320px, 768px and 1280px.
   * Expected: one named button at every width. Forced colors hide the icon
   * img that names the button where it shows only its icon, so this fails
   * there.
   */
  test(
    "[SR-S04] Forced colors keep the button named at 320px, 768px and 1280px",
    { tags: ["SR-BUTTON-NAME-MISSING-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSearch }) => {
      await expectForcedButtonNamedOnce(page, openSearch, "default");
    },
  );

  test("[SR-S05] The field's label shows beside it as the button's text or search icon", async ({
    page,
    openSearch,
  }) => {
    await openSearch("default");
    await expectLabelShownBesideField(page, "default");
  });
});

describe("big variant", () => {
  test("[SR-S01] The form is a search landmark inside the region its section names", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectSearchLandmarkInRegion(page, "big");
  });

  test("[SR-S02] The field is a search box named by its label", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectFieldNamedByLabel(page, "big");
  });

  test("[SR-S03] The button is named once at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectButtonNamedOnce(page, "big");
  });

  /**
   * Scenario: emulate forced colors on the big story and count the buttons
   * named by its word at 320px, 768px and 1280px.
   * Expected: one named button at every width. Forced colors hide the icon
   * img that names the button where it shows only its icon, so this fails
   * there.
   */
  test(
    "[SR-S04] Forced colors keep the button named at 320px, 768px and 1280px",
    { tags: ["SR-BUTTON-NAME-MISSING-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSearch }) => {
      await expectForcedButtonNamedOnce(page, openSearch, "big");
    },
  );

  test("[SR-S05] The field's label shows beside it as the button's text or search icon", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big");
    await expectLabelShownBesideField(page, "big");
  });
});

describe("small variant", () => {
  test("[SR-S01] The form is a search landmark inside the region its section names", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectSearchLandmarkInRegion(page, "small");
  });

  test("[SR-S02] The field is a search box named by its label", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectFieldNamedByLabel(page, "small");
  });

  test("[SR-S03] The button is named once at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectButtonNamedOnce(page, "small");
  });

  /**
   * Scenario: emulate forced colors on the small story and count the buttons
   * named by its word at 320px, 768px and 1280px.
   * Expected: one named button at every width. Forced colors hide the icon
   * img that names the button where it shows only its icon, so this fails
   * there.
   */
  test(
    "[SR-S04] Forced colors keep the button named at 320px, 768px and 1280px",
    { tags: ["SR-BUTTON-NAME-MISSING-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSearch }) => {
      await expectForcedButtonNamedOnce(page, openSearch, "small");
    },
  );

  test("[SR-S05] The field's label shows beside it as the button's text or search icon", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small");
    await expectLabelShownBesideField(page, "small");
  });
});

describe("lang-es variant", () => {
  test("[SR-S01] The form is a search landmark inside the region its section names", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectSearchLandmarkInRegion(page, "lang-es");
  });

  test("[SR-S02] The field is a search box named by its label", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectFieldNamedByLabel(page, "lang-es");
  });

  test("[SR-S03] The button is named once at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectButtonNamedOnce(page, "lang-es");
  });

  /**
   * Scenario: emulate forced colors on the lang-es story and count the buttons
   * named by its word at 320px, 768px and 1280px.
   * Expected: one named button at every width. Forced colors hide the icon
   * img that names the button where it shows only its icon, so this fails
   * there.
   */
  test(
    "[SR-S04] Forced colors keep the button named at 320px, 768px and 1280px",
    { tags: ["SR-BUTTON-NAME-MISSING-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSearch }) => {
      await expectForcedButtonNamedOnce(page, openSearch, "lang-es");
    },
  );

  test("[SR-S05] The field's label shows beside it as the button's text or search icon", async ({
    page,
    openSearch,
  }) => {
    await openSearch("lang-es");
    await expectLabelShownBesideField(page, "lang-es");
  });
});

describe("big-lang-es variant", () => {
  test("[SR-S01] The form is a search landmark inside the region its section names", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectSearchLandmarkInRegion(page, "big-lang-es");
  });

  test("[SR-S02] The field is a search box named by its label", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectFieldNamedByLabel(page, "big-lang-es");
  });

  test("[SR-S03] The button is named once at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectButtonNamedOnce(page, "big-lang-es");
  });

  /**
   * Scenario: emulate forced colors on the big-lang-es story and count the buttons
   * named by its word at 320px, 768px and 1280px.
   * Expected: one named button at every width. Forced colors hide the icon
   * img that names the button where it shows only its icon, so this fails
   * there.
   */
  test(
    "[SR-S04] Forced colors keep the button named at 320px, 768px and 1280px",
    { tags: ["SR-BUTTON-NAME-MISSING-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSearch }) => {
      await expectForcedButtonNamedOnce(page, openSearch, "big-lang-es");
    },
  );

  test("[SR-S05] The field's label shows beside it as the button's text or search icon", async ({
    page,
    openSearch,
  }) => {
    await openSearch("big-lang-es");
    await expectLabelShownBesideField(page, "big-lang-es");
  });
});

describe("small-lang-es variant", () => {
  test("[SR-S01] The form is a search landmark inside the region its section names", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectSearchLandmarkInRegion(page, "small-lang-es");
  });

  test("[SR-S02] The field is a search box named by its label", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectFieldNamedByLabel(page, "small-lang-es");
  });

  test("[SR-S03] The button is named once at 320px, 768px and 1280px", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectButtonNamedOnce(page, "small-lang-es");
  });

  /**
   * Scenario: emulate forced colors on the small-lang-es story and count the buttons
   * named by its word at 320px, 768px and 1280px.
   * Expected: one named button at every width. Forced colors hide the icon
   * img that names the button where it shows only its icon, so this fails
   * there.
   */
  test(
    "[SR-S04] Forced colors keep the button named at 320px, 768px and 1280px",
    { tags: ["SR-BUTTON-NAME-MISSING-FORCED-COLORS", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSearch }) => {
      await expectForcedButtonNamedOnce(page, openSearch, "small-lang-es");
    },
  );

  test("[SR-S05] The field's label shows beside it as the button's text or search icon", async ({
    page,
    openSearch,
  }) => {
    await openSearch("small-lang-es");
    await expectLabelShownBesideField(page, "small-lang-es");
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the default form loses its search role.
   * Expected: the landmark check finds no search landmark.
   */
  test(
    "[SR-S01] A form without the search role fails the landmark check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page
        .locator(".usa-search")
        .evaluate((form) => form.removeAttribute("role"));
      await expect(
        expectSearchLandmarkInRegion(page, "default"),
      ).rejects.toThrow(/Search landmarks/);
    },
  );

  /**
   * Scenario: the default label points at a missing ID.
   * Expected: the field name check finds no search box named Search.
   */
  test(
    "[SR-S02] A label tied to no field fails the field name check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page
        .locator(".usa-search label")
        .evaluate((label) => label.setAttribute("for", "missing"));
      await expect(expectFieldNamedByLabel(page, "default")).rejects.toThrow(
        /Search boxes named "Search"/,
      );
    },
  );

  /**
   * Scenario: the default icon shows beside the button text from 480px up.
   * Expected: the button name check rejects the name "Search Search" at
   * 768px.
   */
  test(
    "[SR-S03] A button named by both its text and icon fails the button name check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search__submit-icon { display: block !important; }",
      });
      await expect(expectButtonNamedOnce(page, "default")).rejects.toThrow(
        /Buttons named "Search" at 768px/,
      );
    },
  );

  /**
   * Scenario: the default button text is made invisible from 480px up, where
   * the icon is hidden.
   * Expected: the visible label check finds nothing shown on the button at
   * 768px.
   */
  test(
    "[SR-S05] A button that shows neither text nor icon fails the visible label check",
    { tags: ["control"] },
    async ({ page, openSearch }) => {
      await openSearch("default");
      await page.addStyleTag({
        content: ".usa-search__submit-text { visibility: hidden; }",
      });
      await expect(
        expectLabelShownBesideField(page, "default"),
      ).rejects.toThrow(/Label shown on the button at 768px/);
    },
  );
});

describe("positive controls", () => {
  /**
   * Scenario: emulate forced colors on the small story after giving its
   * button aria-label "Search".
   * Expected: the forced-colors button name check accepts the named button,
   * so its failure on the shipped markup is the markup's.
   */
  test(
    "[SR-S04] A button with its own aria-label passes the forced-colors button name check",
    { tags: ["control", "WEBKIT-FORCED-COLORS"] },
    async ({ page, openSearch }) => {
      await page.emulateMedia({ forcedColors: "active" });
      await openSearch("small");
      await expectForcedColorsApplied(page);
      await submit(page).evaluate((button) =>
        button.setAttribute("aria-label", "Search"),
      );
      await expectButtonNamedOnce(page, "small");
    },
  );
});
