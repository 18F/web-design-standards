import { describe, expect, test } from "vitest";
import { useTextZoomBrowsers } from "#support/text-zoom.mjs";
import { startFixtureServer } from "#components/usa-process-list/fixture.mjs";
import { expectStepsReadable } from "#components/usa-process-list/assertions.mjs";

const { openUnzoomed, openZoomed } = useTextZoomBrowsers(startFixtureServer);

/** The viewport, and each step's title and number font sizes. */
const measure = (page) =>
  page.evaluate(() => ({
    width: window.innerWidth,
    dpr: window.devicePixelRatio,
    steps: [...document.querySelectorAll(".usa-process-list > li")].map(
      (item) => ({
        title: item
          .querySelector(".usa-process-list__heading")
          .textContent.trim(),
        titleSize: Number.parseFloat(
          getComputedStyle(item.querySelector(".usa-process-list__heading"))
            .fontSize,
        ),
        numberSize: Number.parseFloat(
          getComputedStyle(item, "::before").fontSize,
        ),
      }),
    ),
  }));

/**
 * Scenario: the same variant in default Firefox and in Firefox with 200%
 * text zoom.
 * Expected: every step's title and number are twice their unzoomed size
 * while the viewport width and pixel ratio stay unchanged; steps fit without
 * clipping, overlap or horizontal scrolling, and every number stays painted
 * in its circle clear of the text.
 */
async function expectStepsReadableAtDoubleTextSize(variant) {
  const unzoomed = await openUnzoomed(variant);
  const enlarged = await openZoomed(variant);
  try {
    const before = await measure(unzoomed.page);
    const after = await measure(enlarged.page);
    expect(after.width, "Viewport width").toBe(before.width);
    expect(after.dpr, "Device pixel ratio").toBe(before.dpr);
    expect(before.steps.length, "Steps").toBe(3);
    expect(after.steps, "Zoomed steps").toHaveLength(3);
    for (const [index, step] of after.steps.entries()) {
      const unzoomedStep = before.steps[index];
      expect(step.title, "Zoomed step title").toBe(unzoomedStep.title);
      for (const [label, ratio] of [
        ["title", step.titleSize / unzoomedStep.titleSize],
        ["number", step.numberSize / unzoomedStep.numberSize],
      ]) {
        const name = `Step ${index + 1} ${label} text zoom ratio`;
        expect(ratio, name).toBeGreaterThanOrEqual(1.99);
        expect(ratio, name).toBeLessThanOrEqual(2.01);
      }
    }
    await expectStepsReadable(enlarged.page);
  } finally {
    await Promise.all([unzoomed.close(), enlarged.close()]);
  }
}

describe("default variant", () => {
  test("[PL-Z03] Steps and their numbers fit at 200% text-only zoom", async () => {
    await expectStepsReadableAtDoubleTextSize("default");
  });
});

describe("custom-sizing variant", () => {
  test("[PL-Z03] Steps and their numbers fit at 200% text-only zoom", async () => {
    await expectStepsReadableAtDoubleTextSize("custom-sizing");
  });
});

describe("no-text variant", () => {
  test("[PL-Z03] Step titles and their numbers fit at 200% text-only zoom", async () => {
    await expectStepsReadableAtDoubleTextSize("no-text");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: default step descriptions pinned to their unzoomed height with
 * hidden overflow, in default Firefox and with 200% text zoom.
 * Expected: they fit without text zoom, and the fit check reports text
 * clipped by the description with it.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[PL-Z03] A step description clipped at its unzoomed height fails the text zoom check", async () => {
    const unzoomed = await openUnzoomed("default");
    const enlarged = await openZoomed("default");
    try {
      const descriptions = ".usa-process-list > li > p";
      const heights = await unzoomed.page
        .locator(descriptions)
        .evaluateAll((paragraphs) =>
          paragraphs.map((paragraph) =>
            Math.ceil(paragraph.getBoundingClientRect().height),
          ),
        );
      for (const { page } of [unzoomed, enlarged])
        await page.locator(descriptions).evaluateAll((paragraphs, pinned) => {
          for (const [index, paragraph] of paragraphs.entries()) {
            paragraph.style.height = `${pinned[index]}px`;
            paragraph.style.overflow = "hidden";
          }
        }, heights);
      await expectStepsReadable(unzoomed.page);
      await expect(expectStepsReadable(enlarged.page)).rejects.toThrow(
        /Text is clipped by P/,
      );
    } finally {
      await Promise.all([unzoomed.close(), enlarged.close()]);
    }
  });
});
