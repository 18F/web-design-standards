import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { firefox } from "playwright";
import { newIsolatedContext, openFixturePage } from "#support/isolation.mjs";
import { startFixtureServer } from "#components/usa-tag/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import {
  expectLongTagWraps,
  expectTagFits,
  expectWrappedTextUncovered,
} from "#components/usa-tag/fit.mjs";

/**
 * Firefox text-only zoom at 200%. `ui.textScaleFactor` is the
 * operating-system text scale and `browser.display.os-zoom-behavior: 2`
 * applies it as text zoom, the same mechanism as Firefox "Zoom text only":
 * font sizes double while the layout viewport and device pixel ratio stay the
 * same. The tag text must grow and fit inside its background without
 * clipping or horizontal scrolling.
 */
const textZoom = {
  "ui.textScaleFactor": 200,
  "browser.display.os-zoom-behavior": 2,
};

const server = useFixtureServer(startFixtureServer);
let plain;
let zoomed;
beforeAll(async () => {
  plain = await firefox.launch();
  zoomed = await firefox.launch({ firefoxUserPrefs: textZoom });
});
afterAll(async () => {
  await plain?.close();
  await zoomed?.close();
});

/**
 * Opens a variant, the long tag when `long` is set, in a fresh context of
 * `browser`, with external requests rejected, and closes the context after
 * `run`.
 */
async function withTag(browser, variant, run, { long = false } = {}) {
  const context = await newIsolatedContext(browser, server.url);
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await openFixturePage(page, server.url, {
      variant,
      ...(long ? { long: "1" } : {}),
    });
    return await run(page);
  } finally {
    await context.close();
  }
}

const textMetrics = (page) =>
  page.evaluate(() => ({
    width: window.innerWidth,
    dpr: window.devicePixelRatio,
    root: Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    ),
    tag: Number.parseFloat(
      getComputedStyle(document.querySelector(".usa-tag")).fontSize,
    ),
  }));

/**
 * The root and tag text sizes are twice the unzoomed Firefox sizes; viewport
 * and pixel ratio are unchanged, so this is text zoom rather than full-page
 * zoom.
 */
async function expectDoubledText(page, variant) {
  const baseline = await withTag(plain, variant, textMetrics);
  const current = await textMetrics(page);
  expect(baseline.root, "Unzoomed root font size").toBe(16);
  expect(current.width, "Text-zoomed viewport width").toBe(baseline.width);
  expect(current.dpr, "Text-zoomed device pixel ratio").toBe(baseline.dpr);
  for (const key of ["root", "tag"])
    expect(
      current[key] / baseline[key],
      `Text-zoomed ${key} font size ratio`,
    ).toBeGreaterThanOrEqual(1.99);
}

describe("default variant", () => {
  test("[TG-Z03] Tag text doubles and fits at 200% text-only zoom", async () => {
    await withTag(zoomed, "default", async (page) => {
      await expectDoubledText(page, "default");
      await expectTagFits(page);
    });
  });

  test("[TG-Z03] A long tag wraps and fits at 200% text-only zoom", async () => {
    await withTag(
      zoomed,
      "default",
      async (page) => {
        await expectDoubledText(page, "default");
        await expectLongTagWraps(page);
      },
      { long: true },
    );
  });

  /**
   * Scenario: at 200% text-only zoom, the tag is a block held to 19px, its
   * unzoomed height, that hides its overflow.
   * Expected: the text fit check rejects the tag text clipped by the tag.
   */
  test(
    "[TG-Z03] A tag held to its unzoomed height at 200% text-only zoom fails the text fit check",
    { tags: ["control"] },
    async () => {
      await withTag(zoomed, "default", async (page) => {
        await page.addStyleTag({
          content:
            ".usa-tag { display: inline-block !important; height: 19px !important; overflow: hidden !important; }",
        });
        await expect(expectTagFits(page)).rejects.toThrow(
          "Text is clipped by SPAN",
        );
      });
    },
  );
});

describe("big variant", () => {
  test("[TG-Z03] Tag text doubles and fits at 200% text-only zoom", async () => {
    await withTag(zoomed, "big", async (page) => {
      await expectDoubledText(page, "big");
      await expectTagFits(page);
    });
  });

  test("[TG-Z03] A long tag wraps and fits at 200% text-only zoom", async () => {
    await withTag(
      zoomed,
      "big",
      async (page) => {
        await expectDoubledText(page, "big");
        await expectLongTagWraps(page);
      },
      { long: true },
    );
  });

  /**
   * Only the big tag runs this check. The default tag's overlap grows less
   * than its text at this zoom, and whether its marks reach the overlap
   * depends on the platform's font rendering.
   * Scenario: Firefox 200% text-only zoom on the long big tag, whose commas,
   * semicolon, parentheses, Q and Ç reach below the baseline.
   * Expected: each line's background leaves the text of the line above
   * uncovered, so every character keeps its shape.
   */
  test(
    "[TG-Z03] Each line of a long tag leaves the text above it uncovered at 200% text-only zoom",
    { tags: ["TG-WRAPPED-TEXT-GLYPH"] },
    async () => {
      await withTag(
        zoomed,
        "big",
        async (page) => {
          await expectDoubledText(page, "big");
          await expectWrappedTextUncovered(page);
        },
        { long: true },
      );
    },
  );
});
