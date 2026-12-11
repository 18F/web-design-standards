import { expectFocus } from "#support/focus.mjs";

export const sliderId = "usa-range";

/** The story's initial value, step and maximum. */
export const initialValue = 20;
export const step = 10;
export const maximum = 100;

export const sliderLocator = (page) => page.locator(`#${sliderId}`);

export const readoutLocator = (page) => page.locator(".usa-range__value");

/** The slider's value, its aria-valuetext and the painted value readout. */
export const sliderState = (page) =>
  page.evaluate((id) => {
    const input = document.getElementById(id);
    return {
      value: input.value,
      valuetext: input.getAttribute("aria-valuetext"),
      readout: document.querySelector(".usa-range__value")?.textContent,
    };
  }, sliderId);

/**
 * The state USWDS settles on for `value` in the default story: the readout
 * shows the number and aria-valuetext reads "<value> of 100".
 */
export const settledState = (value) => ({
  value: String(value),
  valuetext: `${value} of ${maximum}`,
  readout: String(value),
});

/** Records every change event the slider fires from now on. */
export const recordChanges = (page) =>
  sliderLocator(page).evaluate((input) => {
    window.sliderChanges = [];
    input.addEventListener("change", () =>
      window.sliderChanges.push(input.value),
    );
  });

export const recordedChanges = (page) =>
  page.evaluate(() => window.sliderChanges);

/** Tabs from the sentinel to the slider. */
export async function tabToSlider(page) {
  await page.locator("#before-range-slider").focus();
  await page.keyboard.press("Tab");
  await expectFocus(page, sliderId);
}
