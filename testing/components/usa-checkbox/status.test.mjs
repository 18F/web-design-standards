import { describe } from "vitest";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { isFocused, pressTimes } from "#support/focus.mjs";

describe("consumer asynchronous status example", () => {
  test("[CB-L01] A selection updates the live status without moving focus", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("status");
    const status = page.getByRole("status");
    expect(await status.innerText()).toBe("");
    expect(
      await status.evaluate(
        (element) =>
          getComputedStyle(element).display !== "none" &&
          getComputedStyle(element).visibility === "visible",
      ),
    ).toBe(true);
    expect(await status.getAttribute("aria-hidden")).not.toBe("true");
    expect(["polite", "assertive"]).toContain(
      (await status.getAttribute("aria-live")) || "polite",
    );
    expect(await status.getAttribute("aria-atomic")).toBe("true");
    await pressTimes(page, "Tab", 3);
    const input = page.locator('input[value="frederick-douglass"]');
    expect(await isFocused(input)).toBe(true);
    await page.keyboard.press("Space");
    await expect
      .poll(() => status.innerText())
      .toBe("Selection saved: Frederick Douglass selected.");
    expect(await isFocused(input)).toBe(true);
    await page.keyboard.press("Space");
    await expect
      .poll(() => status.innerText())
      .toBe("Selection saved: Frederick Douglass removed.");
    expect(await isFocused(input)).toBe(true);
  });
});
