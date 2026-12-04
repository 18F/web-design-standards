import { describe, expect, test } from "vitest";
import { useTextZoomBrowsers } from "#support/text-zoom.mjs";
import { startFixtureServer } from "#components/usa-radio/fixture.mjs";
import { pressTimes } from "#support/focus.mjs";
import { expectLabelsFit } from "#support/layout.mjs";
import { expectRadioLabelsFit } from "#components/usa-radio/fit.mjs";

const { openUnzoomed, openZoomed } = useTextZoomBrowsers(startFixtureServer);

const measure = (page, selector) =>
  page.evaluate(
    (query) => ({
      width: window.innerWidth,
      dpr: window.devicePixelRatio,
      elements: [...document.querySelectorAll(query)].map((element) => ({
        name: `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : `.${element.classList[0]}`}`,
        fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
      })),
    }),
    selector,
  );

/**
 * Keyboard-only empty submission of the consumer validation example, which
 * shows the error and moves focus to the first radio.
 */
async function showErrorByKeyboard(page) {
  await pressTimes(page, "Tab", 3);
  expect(await page.locator(":focus").innerText()).toBe("Continue");
  await page.keyboard.press("Space");
  expect(await page.locator("#radio-error").isVisible()).toBe(true);
}

/**
 * Opens the same example in default Firefox and in Firefox with 200% text
 * zoom, after the same preparation. Every measured element's computed text is
 * twice its unzoomed size while the viewport width and pixel ratio stay
 * unchanged, and the `selector` elements are painted, unclipped and not
 * overlapping without horizontal scrolling. `measured` adds nested text with
 * its own font size, such as the tile description, whose text the fit check
 * reaches through its label but whose size the label's font size does not
 * show.
 */
async function expectTextFitsAtDoubleSize(
  variant,
  {
    selector,
    count,
    measured = selector,
    measuredCount = count,
    prepare = async () => {},
  },
) {
  const unzoomed = await openUnzoomed(variant);
  const enlarged = await openZoomed(variant);
  try {
    await prepare(unzoomed.page);
    await prepare(enlarged.page);
    const before = await measure(unzoomed.page, measured);
    const after = await measure(enlarged.page, measured);
    expect(after.width).toBe(before.width);
    expect(after.dpr).toBe(before.dpr);
    expect(before.elements).toHaveLength(measuredCount);
    expect(after.elements).toHaveLength(measuredCount);
    for (const [index, { name, fontSize }] of after.elements.entries()) {
      expect(name).toBe(before.elements[index].name);
      const ratio = fontSize / before.elements[index].fontSize;
      expect(ratio, `${name} text zoom ratio`).toBeGreaterThanOrEqual(1.99);
      expect(ratio, `${name} text zoom ratio`).toBeLessThanOrEqual(2.01);
    }
    await expectLabelsFit(enlarged.page, { selector, noun: "Radio", count });
  } finally {
    await Promise.all([unzoomed.close(), enlarged.close()]);
  }
}

describe("default variant", () => {
  test("[RB-Z03] Legend and labels fit at 200% text-only zoom", async () => {
    await expectTextFitsAtDoubleSize("default", {
      selector: "legend, .usa-radio__label",
      count: 5,
    });
  });
});

describe("tile variant", () => {
  test("[RB-Z03] Legend, labels and description fit at 200% text-only zoom", async () => {
    await expectTextFitsAtDoubleSize("tile", {
      selector: "legend, .usa-radio__label",
      count: 5,
      measured: "legend, .usa-radio__label, .usa-checkbox__label-description",
      measuredCount: 6,
    });
  });
});

describe("consumer validation example", () => {
  test("[RB-Z03] Legend, labels, hint and error fit at 200% text-only zoom", async () => {
    await expectTextFitsAtDoubleSize("validation", {
      selector: "legend, #radio-hint, #radio-error, .usa-radio__label",
      count: 7,
      prepare: showErrorByKeyboard,
    });
  });
});

describe("negative controls", () => {
  /**
   * Scenario: give every label its unzoomed 22px height with hidden overflow,
   * in default Firefox and at 200% text-only zoom.
   * Expected: the label fit check accepts the unzoomed labels and reports the
   * enlarged text as clipped.
   */
  test(
    "[RB-Z03] A label clipped at its unzoomed height fails the label fit check",
    { tags: ["control"] },
    async () => {
      const clip = ".usa-radio__label{height:22px;overflow:hidden}";
      const unzoomed = await openUnzoomed("default");
      const enlarged = await openZoomed("default");
      try {
        await unzoomed.page.addStyleTag({ content: clip });
        await enlarged.page.addStyleTag({ content: clip });
        await expectRadioLabelsFit(unzoomed.page);
        await expect(expectRadioLabelsFit(enlarged.page)).rejects.toThrow(
          /Text is clipped by LABEL/,
        );
      } finally {
        await Promise.all([unzoomed.close(), enlarged.close()]);
      }
    },
  );
});
