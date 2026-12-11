import { describe } from "vitest";
import { test, expect } from "#components/usa-accordion/browser.mjs";
import { expectTargetSizeMinimum } from "#support/target-size.mjs";
import {
  buttonAt,
  buttons,
  expectOpenPanels,
} from "#components/usa-accordion/assertions.mjs";

/** Move the mouse to the center of a button and press without releasing. */
async function pressButtonCenter(page, index) {
  const box = await buttonAt(page, index).boundingBox();
  expect(box, "Button bounds").not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

/**
 * Scenario: press the mouse on a closed button, then release it on the button
 * or away from it.
 * Expected: the press alone changes nothing; release on the button toggles
 * the panel; release away from it leaves every panel as it was.
 */
async function expectReleaseOnButtonToggles(page) {
  await expectOpenPanels(page, [0]);
  await pressButtonCenter(page, 1);
  await expectOpenPanels(page, [0]);
  await page.mouse.up();
  await expectOpenPanels(page, [1]);
}

async function expectReleaseAwayCancels(page) {
  await expectOpenPanels(page, [0]);
  await pressButtonCenter(page, 1);
  await expectOpenPanels(page, [0]);
  await page.mouse.move(1, 1);
  await page.mouse.up();
  await expectOpenPanels(page, [0]);
}

/**
 * Scenario: measure each button and hit-test its center and area.
 * Expected: the pointer reaches every button at its center, and every button
 * holds an uncovered 24 by 24px square.
 */
async function expectTargetsMeetMinimum(page) {
  const targets = await expectTargetSizeMinimum(buttons(page), {
    spacing: false,
  });
  expect(targets, "Targets").toHaveLength(5);
}

describe("default variant", () => {
  test("[AC-P01] A mouse press toggles nothing until release on the button", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectReleaseOnButtonToggles(page);
  });

  test("[AC-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectReleaseAwayCancels(page);
  });

  test("[AC-P02] Each button is at least 24px or spaced apart", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectTargetsMeetMinimum(page);
  });

  /**
   * Scenario: shrink every button's padding, font size and line height so it
   * is under 24px tall.
   * Expected: the target size check rejects the first button.
   */
  test(
    "[AC-P02] An undersized button fails the target size check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content:
          ".usa-accordion__button { padding: 0 0 0 3.5rem !important; font-size: 10px !important; line-height: 1 !important; }",
      });
      await expect(expectTargetsMeetMinimum(page)).rejects.toThrow(
        /usa-accordion__button "First .* holds no uncovered 24x24 square/,
      );
    },
  );
});

describe("bordered variant", () => {
  test("[AC-P02] Each button is at least 24px or spaced apart", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectTargetsMeetMinimum(page);
  });
});

describe("multiselectable variant", () => {
  test("[AC-P01] A mouse release away from the button cancels the toggle", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectReleaseAwayCancels(page);
  });
});
