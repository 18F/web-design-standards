import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-time-picker/fixture.mjs";
import { useFixtureServer } from "#support/fixture-server.mjs";
import { isFocused } from "#support/focus.mjs";
import { expectTimePickerContentFits } from "#components/usa-time-picker/assertions.mjs";
import {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomedTimePicker,
} from "#components/usa-time-picker/zoom.mjs";

const server = useFixtureServer(startFixtureServer);

const latestTimes = {
  default: { value: "23:30", name: "11:30pm", count: 48 },
  limits: { value: "17:00", name: "5:00pm", count: 33 },
};

/**
 * With a long label and hint: Tab in, walk the whole list by keyboard to the
 * latest time, choose it, clear it from the clear button and Tab out.
 */
async function expectUsableAtZoom(variant, factor) {
  const latest = latestTimes[variant];
  const browser = await openZoomedTimePicker(`${server.url}/?long=1`, {
    variant,
    factor,
  });
  try {
    const { page } = browser;
    await expectActualZoom(browser, factor);
    await expectTimePickerContentFits(page);
    await page.locator("#before-time-picker").focus();
    await page.keyboard.press("Tab");
    const input = page.getByRole("combobox");
    expect(await isFocused(input)).toBe(true);
    await page.keyboard.press("ArrowDown");
    expect(await input.getAttribute("aria-expanded")).toBe("true");
    const options = page.getByRole("option");
    expect(await options.count()).toBe(latest.count);
    for (let step = 0; step < latest.count; step += 1)
      await page.keyboard.press("ArrowDown");
    const last = options.last();
    expect(await last.innerText()).toBe(latest.name);
    expect(await isFocused(last)).toBe(true);
    expect(await input.getAttribute("aria-activedescendant")).toBe(
      await last.getAttribute("id"),
    );
    expect(
      await page.getByRole("listbox").evaluate((element) => element.scrollTop),
    ).toBeGreaterThan(0);
    await expectTimePickerContentFits(page);
    await page.keyboard.press("Enter");
    expect(await input.inputValue()).toBe(latest.name);
    expect(await page.locator("select").inputValue()).toBe(latest.value);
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
    await expectTimePickerContentFits(page);
    await page.keyboard.press("Tab");
    expect(await isFocused(page.locator("#after-time-picker"))).toBe(true);
    await expectZoomUnchanged(browser, factor);
  } finally {
    await browser.close();
  }
}

describe("default variant with long content", () => {
  test("[TP-Z01] Content fits and keyboard choice and clearing work at 125% zoom", async () => {
    await expectUsableAtZoom("default", 1.25);
  });

  test("[TP-Z01] Content fits and keyboard choice and clearing work at 150% zoom", async () => {
    await expectUsableAtZoom("default", 1.5);
  });

  test("[TP-Z01] Content fits and keyboard choice and clearing work at 175% zoom", async () => {
    await expectUsableAtZoom("default", 1.75);
  });

  test("[TP-Z01] Content fits and keyboard choice and clearing work at 200% zoom", async () => {
    await expectUsableAtZoom("default", 2);
  });

  test("[TP-Z02] Content fits and keyboard choice and clearing work at 400% zoom", async () => {
    await expectUsableAtZoom("default", 4);
  });
});

describe("limits configuration with long content", () => {
  test("[TP-Z01] Content fits and keyboard choice and clearing work at 125% zoom", async () => {
    await expectUsableAtZoom("limits", 1.25);
  });

  test("[TP-Z01] Content fits and keyboard choice and clearing work at 150% zoom", async () => {
    await expectUsableAtZoom("limits", 1.5);
  });

  test("[TP-Z01] Content fits and keyboard choice and clearing work at 175% zoom", async () => {
    await expectUsableAtZoom("limits", 1.75);
  });

  test("[TP-Z01] Content fits and keyboard choice and clearing work at 200% zoom", async () => {
    await expectUsableAtZoom("limits", 2);
  });

  test("[TP-Z02] Content fits and keyboard choice and clearing work at 400% zoom", async () => {
    await expectUsableAtZoom("limits", 4);
  });
});
