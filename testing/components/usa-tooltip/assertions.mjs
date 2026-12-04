import { expect } from "vitest";
import {
  expectFocusRingPaintedOver,
  expectFocusRingSurroundContrast,
  expectTextContrast,
} from "#support/color.mjs";
import { tabTo } from "#support/focus.mjs";
import { expectInsideViewport } from "#support/layout.mjs";
import { elementImage } from "#support/pixels.mjs";
import {
  expectShown,
  labelOf,
  shipped,
  tooltipAt,
  triggerAt,
} from "#components/usa-tooltip/tooltips.mjs";

export const beforeTooltips = (page) => page.locator("#before-tooltip");

/**
 * Tabs from the sentinel onto each shipped trigger of `variant` in turn,
 * passing over any other link or button between them, waits for that
 * trigger's tooltip alone to show and hands `run` the trigger's index and
 * label.
 */
export async function focusEachTrigger(page, variant, run) {
  await beforeTooltips(page).focus();
  for (const index of shipped[variant].keys()) {
    const trigger = triggerAt(page, index);
    await tabTo(page, trigger, { limit: 20 });
    const label = await labelOf(trigger);
    await expectShown(page, [index], `with focus on ${label}`);
    await run(index, label);
  }
}

/**
 * Takes each trigger's image before focus, noting the scroll position each
 * capture needed, then Tabs onto each trigger, presses Escape so its tooltip
 * hides, and scrolls back to that position, so the ring is sampled against
 * the page as it was.
 */
export async function expectFocusRingOnEachTrigger(page, variant) {
  await beforeTooltips(page).focus();
  const before = [];
  for (const index of shipped[variant].keys()) {
    const image = await elementImage(page, triggerAt(page, index));
    before.push({ image, scrollY: await page.evaluate(() => window.scrollY) });
  }
  await focusEachTrigger(page, variant, async (index, label) => {
    await page.keyboard.press("Escape");
    await expectShown(page, [], `after Escape on ${label}`);
    const { image, scrollY } = before[index];
    await page.evaluate((top) => window.scrollTo(0, top), scrollY);
    await expectFocusRingPaintedOver(
      page,
      triggerAt(page, index),
      image,
      label,
      { neighbors: ".usa-button" },
    );
  });
}

/** Each trigger's focus ring, with its tooltip dismissed, against its gap and the page beyond. */
export async function expectFocusRingContrastOnEachTrigger(page, variant) {
  await focusEachTrigger(page, variant, async (index, label) => {
    await page.keyboard.press("Escape");
    await expectShown(page, [], `after Escape on ${label}`);
    await expectFocusRingSurroundContrast(page, triggerAt(page, index), label, {
      neighbors: ".usa-button",
    });
  });
}

/** Each tooltip's text against its own background while it is shown. */
export async function expectTooltipTextContrast(page, variant, state) {
  await focusEachTrigger(page, variant, async (index) => {
    await expectTextContrast(await tooltipAt(page, index), { state });
  });
}

/**
 * The shown tooltip of the trigger at `index` lies between the viewport's
 * left and right edges and below the top of the page, leaves the page no
 * wider than the viewport, keeps its text on its own background and does
 * not overlap its trigger.
 */
async function expectTooltipFits(page, index) {
  const tooltip = await tooltipAt(page, index);
  await expectInsideViewport(page, {
    selector: `[id="${await tooltip.getAttribute("id")}"]`,
    count: 1,
  });
  const problems = await tooltip.evaluate((element, triggerIndex) => {
    const trigger = document.querySelectorAll(".usa-tooltip__trigger")[
      triggerIndex
    ];
    const name = `The "${element.textContent.trim()}" tooltip`;
    const box = element.getBoundingClientRect();
    const target = trigger.getBoundingClientRect();
    const found = [];
    if (box.top + window.scrollY < -1)
      found.push(`${name} starts above the page`);
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth)
      found.push(
        `${name} makes the page ${scrollWidth}px wide in a ${clientWidth}px viewport`,
      );
    const range = document.createRange();
    range.selectNodeContents(element);
    if (
      [...range.getClientRects()].some(
        (line) =>
          line.left < box.left - 1 ||
          line.right > box.right + 1 ||
          line.top < box.top - 1 ||
          line.bottom > box.bottom + 1,
      )
    )
      found.push(`${name} spills its text past its background`);
    if (
      Math.min(box.right, target.right) - Math.max(box.left, target.left) > 1 &&
      Math.min(box.bottom, target.bottom) - Math.max(box.top, target.top) > 1
    )
      found.push(`${name} must not overlap its trigger`);
    return found;
  }, index);
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}

/** Tabs onto each shipped trigger and checks that its shown tooltip fits. */
export async function expectEachTooltipFits(page, variant) {
  await focusEachTrigger(page, variant, (index) =>
    expectTooltipFits(page, index),
  );
}
