import { describe } from "vitest";
import { test, expect } from "#components/usa-range-slider/browser.mjs";
import {
  initialValue,
  readoutLocator,
  settledState,
  sliderId,
  sliderLocator,
  sliderState,
  tabToSlider,
} from "#components/usa-range-slider/slider.mjs";

const label = "Range slider";
const hint = "Move the slider to change the value";

const snapshot = (page) => page.locator("#range-slider-example").ariaSnapshot();

/**
 * The slider's accessible name is exactly its visible label, and its
 * aria-describedby resolves to the visible hint.
 */
async function expectNamedAndDescribed(page) {
  expect(
    await page
      .getByRole("slider", { name: label, exact: true })
      .evaluate((element) => element.id),
  ).toBe(sliderId);
  const labelElement = page.locator(`label[for="${sliderId}"]`);
  expect(await labelElement.isVisible()).toBe(true);
  expect((await labelElement.innerText()).trim()).toBe(label);
  const description = await sliderLocator(page).evaluate((element) =>
    element
      .getAttribute("aria-describedby")
      .split(/\s+/)
      .map((id) => {
        const matches = document.querySelectorAll(`[id="${id}"]`);
        return { count: matches.length, text: matches[0]?.textContent.trim() };
      }),
  );
  expect(description).toEqual([{ count: 1, text: hint }]);
  expect(await page.getByText(hint, { exact: true }).isVisible()).toBe(true);
}

/** The slider role and current value, and the aria-valuetext USWDS writes. */
async function expectSliderExposes(page, valuetext) {
  const slider = page.getByRole("slider", { name: label, exact: true });
  expect(await slider.ariaSnapshot()).toBe(
    `- slider "${label}": "${initialValue}"`,
  );
  expect(await slider.getAttribute("aria-valuetext")).toBe(valuetext);
}

/**
 * The painted readout is aria-hidden, so the accessibility tree reads the
 * value once, as the slider's own value.
 */
async function expectReadoutReadOnce(page) {
  expect(
    await readoutLocator(page).evaluate((element) => ({
      hidden: element.getAttribute("aria-hidden"),
      text: element.textContent,
    })),
  ).toEqual({ hidden: "true", text: String(initialValue) });
  expect(await snapshot(page)).toBe(
    `- text: ${label} ${hint}\n- slider "${label}": "${initialValue}"`,
  );
}

/** Each of `keys` leaves the value, value text and readout at 20. */
async function expectKeysKeepInitialValue(page, keys) {
  for (const key of keys) {
    await page.keyboard.press(key);
    expect(await sliderState(page), `State after ${key}`).toEqual(
      settledState(initialValue),
    );
  }
}

describe("default variant", () => {
  test("[RS-S01] The slider is named by its visible label and described by the hint", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectNamedAndDescribed(page);
  });

  test("[RS-S02] The slider is exposed with its value and value text", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectSliderExposes(page, "20 of 100");
  });

  test("[RS-S03] Each arrow key updates the value text and the painted readout with the value", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await tabToSlider(page);
    await page.keyboard.press("ArrowRight");
    expect(await sliderState(page)).toEqual(settledState(30));
    await page.keyboard.press("ArrowRight");
    expect(await sliderState(page)).toEqual(settledState(40));
    await page.keyboard.press("ArrowLeft");
    expect(await sliderState(page)).toEqual(settledState(30));
  });

  test("[RS-S04] The painted readout is hidden from the accessibility tree so the value is read once", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider();
    await expectReadoutReadOnce(page);
  });

  /**
   * Scenario: the painted readout loses aria-hidden, so the accessibility
   * tree holds the value twice.
   * Expected: the read-once check rejects the exposed readout.
   */
  test(
    "[RS-S04] A painted readout left in the accessibility tree fails the read-once check",
    { tags: ["control"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider();
      await readoutLocator(page).evaluate((element) =>
        element.removeAttribute("aria-hidden"),
      );
      await expect(expectReadoutReadOnce(page)).rejects.toThrow(
        /to deeply equal/,
      );
    },
  );
});

describe("unit configuration", () => {
  test("[RS-S02-unit] The slider is exposed with its value and value text", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("unit");
    await expectSliderExposes(page, "20 percent of 100");
  });
});

describe("preposition configuration", () => {
  test("[RS-S02-preposition] The slider is exposed with its value and value text", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("preposition");
    await expectSliderExposes(page, "20 de 100");
  });
});

describe("disabled variant", () => {
  test("[RS-S01] The slider is named by its visible label and described by the hint", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("disabled");
    await expectNamedAndDescribed(page);
  });

  test("[RS-S05] The slider is exposed as disabled", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("disabled");
    expect(
      await page
        .getByRole("slider", { name: label, exact: true })
        .ariaSnapshot(),
    ).toBe(`- slider "${label}" [disabled]: "${initialValue}"`);
  });
});

describe("aria-disabled variant", () => {
  test("[RS-S01] The slider is named by its visible label and described by the hint", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("aria-disabled");
    await expectNamedAndDescribed(page);
  });

  test("[RS-S05] The slider is exposed as disabled", async ({
    page,
    openRangeSlider,
  }) => {
    await openRangeSlider("aria-disabled");
    expect(
      await page
        .getByRole("slider", { name: label, exact: true })
        .ariaSnapshot(),
    ).toBe(`- slider "${label}" [disabled]: "${initialValue}"`);
  });

  /**
   * Scenario: Tab into the aria-disabled slider and press ArrowRight, End and
   * PageUp.
   * Expected: the value, value text and readout keep the initial 20.
   */
  test(
    "[RS-S06] Keys leave the value of a slider exposed as disabled unchanged",
    { tags: ["RS-ARIA-DISABLED"] },
    async ({ page, openRangeSlider }) => {
      await openRangeSlider("aria-disabled");
      await tabToSlider(page);
      await expectKeysKeepInitialValue(page, ["ArrowRight", "End", "PageUp"]);
    },
  );
});
