import { expect } from "vitest";
import { expectEdgeContrast, expectTextContrast, rgb } from "./color.mjs";
import { trimmedText } from "./text.mjs";

// Proves that emulated forced colors actually force colors, so a forced-colors
// check cannot pass in a browser that only matches the media query. Playwright
// WebKit matches (forced-colors: active) but keeps authored colors; Chromium
// and Firefox replace them with Canvas and CanvasText. Tests that emulate
// forced colors call this first and carry the WEBKIT-FORCED-COLORS tag.
export async function expectForcedColorsApplied(page) {
  const probe = await page.evaluate(() => {
    const authored = document.createElement("span");
    authored.style.color = "rgb(1, 2, 3)";
    authored.style.backgroundColor = "rgb(4, 5, 6)";
    const system = document.createElement("span");
    system.style.color = "CanvasText";
    system.style.backgroundColor = "Canvas";
    system.style.forcedColorAdjust = "none";
    document.body.append(authored, system);
    const [forced, expected] = [authored, system].map((element) => {
      const style = getComputedStyle(element);
      return { color: style.color, background: style.backgroundColor };
    });
    authored.remove();
    system.remove();
    return {
      matches: window.matchMedia("(forced-colors: active)").matches,
      forced,
      expected,
    };
  });
  expect(
    probe,
    "Forced-colors prerequisite: the browser must match (forced-colors: active) and replace authored colors with Canvas and CanvasText",
  ).toEqual({
    matches: true,
    forced: probe.expected,
    expected: probe.expected,
  });
}

// Proves that the emulated forced palette is dark: Canvas resolves to black.
// Chromium emulates a dark forced palette when the page also prefers a dark
// color scheme, as `emulateMedia` with `colorScheme: "dark"` requests. Firefox
// keeps its light palette, so only Chromium can run a dark check.
export async function expectDarkCanvas(page) {
  const canvas = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "Canvas";
    probe.style.forcedColorAdjust = "none";
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  expect(canvas, "Dark forced-colors prerequisite: Canvas").toBe(
    "rgb(0, 0, 0)",
  );
}

// A CSS system color keyword such as GrayText, as the browser resolves it.
async function systemColor(page, keyword) {
  return page.evaluate((color) => {
    const probe = document.createElement("span");
    probe.style.color = color;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, keyword);
}

// Native disabled `selector` matches take the system GrayText color under
// forced colors, for their text and for their border when they draw one.
// aria-disabled matches must look the same, and enabled matches must not.
// `nameOf` names an element in messages.
export async function expectDisabledUseGrayText(
  page,
  { selector, nameOf = trimmedText },
) {
  await expectForcedColorsApplied(page);
  const grayText = rgb(await systemColor(page, "GrayText"));
  const paint = (element) =>
    element.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        text: style.color,
        border: style.borderTopColor,
        borderWidth: Number.parseFloat(style.borderTopWidth),
      };
    });
  const disabled = await page
    .locator(`${selector}:disabled, ${selector}[aria-disabled="true"]`)
    .all();
  expect(disabled.length).toBeGreaterThan(0);
  for (const element of disabled) {
    const name = await nameOf(element);
    const { text, border, borderWidth } = await paint(element);
    expect(rgb(text), `${name} text must use GrayText`).toEqual(grayText);
    if (borderWidth > 0)
      expect(rgb(border), `${name} border must use GrayText`).toEqual(grayText);
  }
  const enabled = await page
    .locator(`${selector}:not(:disabled):not([aria-disabled="true"])`)
    .all();
  for (const element of enabled)
    expect(
      rgb((await paint(element)).text),
      `${await nameOf(element)} text must not use GrayText`,
    ).not.toEqual(grayText);
}

// Under forced colors, every `selector` match paints an edge that contrasts
// with the page and text that contrasts with its fill. Edges that touch
// another control or a `neighbors` match are not sampled, as in
// expectEdgeContrast. `nameOf` names an element in messages.
export async function expectForcedEdgeAndTextContrast(
  page,
  { selector, neighbors, nameOf = trimmedText },
) {
  await expectForcedColorsApplied(page);
  const elements = await page.locator(selector).all();
  expect(elements.length).toBeGreaterThan(0);
  for (const element of elements) {
    const name = await nameOf(element);
    await expectEdgeContrast(page, element, name, { neighbors });
    await expectTextContrast(element, { state: "forced colors" });
  }
}
