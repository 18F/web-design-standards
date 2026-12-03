import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-combo-box/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { isFocused } from "#support/focus.mjs";
import { expectComboContentFits } from "#components/usa-combo-box/assertions.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedComboBox,
} from "#components/usa-combo-box/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

/**
 * With long label and option text: Tab in, walk the whole list by keyboard to
 * Yuzu, choose it, clear it from the clear button and Tab out.
 */
async function expectUsableAtZoom(variant, factor) {
  const browser = await openZoomedComboBox(`${server.url}/?long=1`, {
    variant,
    factor,
  });
  try {
    const { page } = browser;
    await expectActualZoom(browser, factor);
    await expectComboContentFits(page);
    await page.locator("#before-combo-box").focus();
    await page.keyboard.press("Tab");
    const input = page.getByRole("combobox");
    expect(await isFocused(input)).toBe(true);
    await page.keyboard.press("ArrowDown");
    expect(await input.getAttribute("aria-expanded")).toBe("true");
    const options = page.getByRole("option");
    const count = await options.count();
    expect(count).toBeGreaterThan(20);
    for (let step = 0; step < count; step += 1)
      await page.keyboard.press("ArrowDown");
    const last = options.last();
    expect(await last.innerText()).toBe("Yuzu");
    expect(await isFocused(last)).toBe(true);
    expect(await input.getAttribute("aria-activedescendant")).toBe(
      await last.getAttribute("id"),
    );
    expect(
      await page.getByRole("listbox").evaluate((element) => element.scrollTop),
    ).toBeGreaterThan(0);
    await expectComboContentFits(page);
    await page.keyboard.press("Enter");
    expect(await input.inputValue()).toBe("Yuzu");
    expect(await page.locator("select").inputValue()).toBe("yuzu");
    expect(await input.getAttribute("aria-expanded")).toBe("false");
    expect(await isFocused(input)).toBe(true);
    await page.keyboard.press("Tab");
    expect(
      await isFocused(
        page.getByRole("button", { name: "Clear the select contents" }),
      ),
    ).toBe(true);
    await page.keyboard.press("Space");
    expect(await input.inputValue()).toBe("");
    expect(await page.locator("select").inputValue()).toBe("");
    expect(await isFocused(input)).toBe(true);
    await expectComboContentFits(page);
    await page.keyboard.press("Tab");
    expect(await isFocused(page.locator("#after-combo-box"))).toBe(true);
    await expectZoomUnchanged(browser, factor);
  } finally {
    await browser.close();
  }
}

describe("default variant with long content", () => {
  test("[CX-Z01] Content fits and keyboard choice and clearing work at 125% zoom", async () => {
    await expectUsableAtZoom("default", 1.25);
  });

  test("[CX-Z01] Content fits and keyboard choice and clearing work at 150% zoom", async () => {
    await expectUsableAtZoom("default", 1.5);
  });

  test("[CX-Z01] Content fits and keyboard choice and clearing work at 175% zoom", async () => {
    await expectUsableAtZoom("default", 1.75);
  });

  test("[CX-Z01] Content fits and keyboard choice and clearing work at 200% zoom", async () => {
    await expectUsableAtZoom("default", 2);
  });

  test("[CX-Z02] Content fits and keyboard choice and clearing work at 400% zoom", async () => {
    await expectUsableAtZoom("default", 4);
  });
});

describe("preset configuration with long content", () => {
  test("[CX-Z01] Content fits and keyboard choice and clearing work at 125% zoom", async () => {
    await expectUsableAtZoom("preset", 1.25);
  });

  test("[CX-Z01] Content fits and keyboard choice and clearing work at 150% zoom", async () => {
    await expectUsableAtZoom("preset", 1.5);
  });

  test("[CX-Z01] Content fits and keyboard choice and clearing work at 175% zoom", async () => {
    await expectUsableAtZoom("preset", 1.75);
  });

  test("[CX-Z01] Content fits and keyboard choice and clearing work at 200% zoom", async () => {
    await expectUsableAtZoom("preset", 2);
  });

  test("[CX-Z02] Content fits and keyboard choice and clearing work at 400% zoom", async () => {
    await expectUsableAtZoom("preset", 4);
  });
});
