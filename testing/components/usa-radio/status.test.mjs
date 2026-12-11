import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";
import { expectFocus, pressTimes } from "#support/focus.mjs";

describe("consumer asynchronous status example", () => {
  test("[RB-L01] A selection updates the live status without moving focus", async ({
    page,
    openRadio,
  }) => {
    await openRadio("status");
    const status = page.getByRole("status");
    expect(await status.innerText()).toBe("");
    expect(
      await status.evaluate((element) => {
        const style = getComputedStyle(element);
        return style.display !== "none" && style.visibility === "visible";
      }),
    ).toBe(true);
    expect(await status.getAttribute("aria-atomic")).toBe("true");
    await pressTimes(page, "Tab", 2);
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => status.innerText())
      .toBe("Selection saved: Frederick Douglass.");
    expect(await status.isVisible()).toBe(true);
    await expectFocus(page, "historical-douglass");
    expect(await page.locator("input:checked").count()).toBe(1);
  });
});
