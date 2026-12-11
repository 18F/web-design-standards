import { expect } from "vitest";
import { expectInsideViewport, expectLabelsFit } from "#support/layout.mjs";
import { field, submit } from "#components/usa-search/assertions.mjs";

/**
 * Scenario: measure the field, the button and whichever label the button
 * shows at the current width: its text or its icon.
 * Expected: the field and button lie inside the viewport without
 * overlapping, the page does not scroll horizontally, and the text is
 * painted and unclipped or the icon lies inside the viewport.
 */
export async function expectSearchFits(page) {
  await expectInsideViewport(page, {
    selector: ".usa-search :is(input, button)",
    count: 2,
  });
  const [input, button] = [
    await field(page).boundingBox(),
    await submit(page).boundingBox(),
  ];
  expect(
    Math.min(input.x + input.width, button.x + button.width) -
      Math.max(input.x, button.x),
    "Horizontal overlap of the field and the button",
  ).toBeLessThanOrEqual(0);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
    "Horizontal scroll distance",
  ).toBeLessThanOrEqual(0);
  if (await submit(page).locator(".usa-search__submit-text").isVisible())
    await expectLabelsFit(page, {
      selector: ".usa-search button",
      noun: "Search",
      count: 1,
    });
  else
    await expectInsideViewport(page, {
      selector: ".usa-search__submit-icon",
      count: 1,
    });
}
