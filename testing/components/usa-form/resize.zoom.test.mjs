import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-form/fixture.mjs";
import { forRow } from "#support/rows.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { resizeFactors } from "#support/zoom/driver.mjs";
import {
  expectFormFits,
  expectPageFitsAtZoom,
} from "#components/usa-form/fit.mjs";
import {
  fieldsOf,
  fillFields,
  submitWithErrors,
} from "#components/usa-form/form.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedForm,
} from "#components/usa-form/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * Opens `variant` in a fresh browser profile at `factor` tab zoom and closes
 * it after `run`.
 */
async function withZoomedForm(variant, factor, run) {
  const zoomed = await openZoomedForm(server.url, { variant, factor });
  try {
    await run(zoomed);
  } finally {
    await zoomed.close();
  }
}

/** Fills in every field of a single form story. */
const enterFields = (page, variant) => fillFields(page, fieldsOf(variant));

/** Leaves a page as it loads, for stories without fields to fill in. */
const asLoaded = async () => {};

/**
 * At each browser zoom factor, in its own profile, `prepare` readies the
 * page of `variant`, by default filling in every field, and `fits` checks
 * that its legends, labels, hints and buttons stay readable, uncut and
 * inside the viewport. At 400% the viewport is 320px wide.
 */
async function expectFitsAtZoom(
  variant,
  factors,
  { prepare = enterFields, fits = expectFormFits } = {},
) {
  for (const factor of factors)
    await forRow(`${factor * 100}%`, () =>
      withZoomedForm(variant, factor, async (zoomed) => {
        const current = await expectActualZoom(zoomed, factor);
        if (factor === 4)
          expect(current.width, "Zoomed viewport width").toBe(320);
        await prepare(zoomed.page, variant);
        await fits(zoomed.page, variant);
        await expectZoomUnchanged(zoomed, factor);
      }),
    );
}

describe("mailing address variant", () => {
  test("[FM-Z01] Text and fields fit with an address entered from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("mailing-address", resizeFactors);
  });

  test("[FM-Z02] Text and fields fit with an address entered at 400% zoom", async () => {
    await expectFitsAtZoom("mailing-address", [4]);
  });
});

describe("name variant", () => {
  test("[FM-Z01] Text, hints and fields fit with a name entered from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("name", resizeFactors);
  });
});

describe("reset password variant", () => {
  test("[FM-Z01] Text, alert, fields and buttons fit with a password entered from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("reset-password", resizeFactors);
  });

  test("[FM-Z02] Text, alert, fields and buttons fit with a password entered at 400% zoom", async () => {
    await expectFitsAtZoom("reset-password", [4]);
  });
});

describe("sign in variant", () => {
  test("[FM-Z01] Text, fields, buttons and link fit with credentials entered from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("sign-in", resizeFactors);
  });

  test("[FM-Z02] Text, fields, buttons and link fit with credentials entered at 400% zoom", async () => {
    await expectFitsAtZoom("sign-in", [4]);
  });
});

describe("spanish sign in variant", () => {
  test("[FM-Z01] Text, fields, buttons and link fit with credentials entered from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("sign-in-spanish", resizeFactors);
  });
});

describe("multiple sign in variant", () => {
  test("[FM-Z01] The sign-in card, value propositions and links fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("sign-in-multiple", resizeFactors, {
      prepare: asLoaded,
      fits: expectPageFitsAtZoom,
    });
  });
});

describe("spanish multiple sign in variant", () => {
  test("[FM-Z01] The sign-in card, value propositions and links fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("sign-in-multiple-spanish", resizeFactors, {
      prepare: asLoaded,
      fits: expectPageFitsAtZoom,
    });
  });
});

describe("disabled variant", () => {
  test("[FM-Z01] Every legend, label, hint, field and button fits from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("disabled", resizeFactors, { prepare: asLoaded });
  });
});

describe("error variant", () => {
  test("[FM-Z01] The alert, error messages, labels, fields and buttons fit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("error", resizeFactors, { prepare: asLoaded });
  });
});

describe("consumer validation example", () => {
  test("[FM-Z01] Error messages, text and fields fit after a failed submit from 125% to 200% zoom", async () => {
    await expectFitsAtZoom("validation", resizeFactors, {
      prepare: submitWithErrors,
    });
  });
});

describe("negative controls", () => {
  /**
   * Scenario: at 200% zoom the viewport is 640px wide, and the city field is
   * fixed at 700px, which runs past its right edge.
   * Expected: the fit check rejects the city field that ends outside the
   * viewport.
   */
  test(
    "[FM-Z01] A page with a field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedForm("mailing-address", 2, async ({ page }) => {
        await page.addStyleTag({
          content: "#city { max-width: none; width: 700px; }",
        });
        await expect(expectFormFits(page, "mailing-address")).rejects.toThrow(
          /input#city ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 200% zoom the error collection's text input is fixed at
   * 700px, wider than the 640px viewport.
   * Expected: the fit check rejects the text input that ends outside the
   * viewport.
   */
  test(
    "[FM-Z01] A collection with a field wider than the zoomed viewport fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedForm("error", 2, async ({ page }) => {
        await page.addStyleTag({
          content: "#input-type-text { max-width: none; width: 700px; }",
        });
        await expect(expectFormFits(page, "error")).rejects.toThrow(
          /input#input-type-text ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 200% zoom the multiple sign-in page's columns may not wrap,
   * so the value proposition column sits beside the card past the right
   * edge.
   * Expected: the fit check rejects text that ends outside the viewport.
   */
  test(
    "[FM-Z01] A multiple sign-in page whose columns do not wrap at 200% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedForm("sign-in-multiple", 2, async ({ page }) => {
        await page.addStyleTag({
          content:
            "#form-example .grid-row { flex-wrap: nowrap; } #form-example .grid-row > div { flex: 0 0 600px; }",
        });
        await expect(
          expectPageFitsAtZoom(page, "sign-in-multiple"),
        ).rejects.toThrow(/ends outside the viewport/);
      });
    },
  );

  /**
   * Scenario: at 200% zoom the body of the multiple sign-in page shows its
   * horizontal overflow, so the grid row's 4px overhang can be scrolled to.
   * Expected: the fit check rejects the page the user can scroll
   * horizontally.
   */
  test(
    "[FM-Z01] A multiple sign-in page that scrolls to its overhanging row at 200% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedForm("sign-in-multiple", 2, async ({ page }) => {
        await page.addStyleTag({
          content: "body { overflow-x: visible !important; }",
        });
        await expect(
          expectPageFitsAtZoom(page, "sign-in-multiple"),
        ).rejects.toThrow(/Sign-in page must not scroll horizontally/);
      });
    },
  );

  /**
   * Scenario: at 400% zoom the show password button may not wrap its text
   * and is pushed 260px right, so the 320px viewport cuts it off.
   * Expected: the fit check rejects the button text that ends outside the
   * viewport.
   */
  test(
    "[FM-Z02] A page whose show password button runs past the edge at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedForm("sign-in", 4, async ({ page }) => {
        await page.addStyleTag({
          content:
            ".usa-show-password { white-space: nowrap; margin-left: 260px; }",
        });
        await expect(expectFormFits(page, "sign-in")).rejects.toThrow(
          /button "Show password" ends outside the viewport/,
        );
      });
    },
  );

  /**
   * Scenario: at 400% zoom the sign-in legend is held to 6px tall with
   * hidden overflow, so it clips its own text.
   * Expected: the fit check rejects the clipped legend.
   */
  test(
    "[FM-Z02] A page with a clipped legend at 400% zoom fails the fit check",
    { tags: ["control"] },
    async () => {
      await withZoomedForm("sign-in", 4, async ({ page }) => {
        await page.addStyleTag({
          content:
            "#form-example legend { display: block; height: 6px; overflow: hidden; }",
        });
        await expect(expectFormFits(page, "sign-in")).rejects.toThrow(
          /Text is clipped/,
        );
      });
    },
  );
});
