import { expect } from "vitest";

/**
 * Each story's section name and the word its label, button text and icon alt
 * repeat. The Spanish stories translate the word, not the section name.
 */
export const stories = {
  default: { region: "Search component", label: "Search" },
  big: { region: "Big search component", label: "Search" },
  small: { region: "Small search component", label: "Search" },
  "lang-es": { region: "Default (Spanish) search component", label: "Buscar" },
  "big-lang-es": { region: "Big (Spanish) search component", label: "Buscar" },
  "small-lang-es": {
    region: "Small (Spanish) search component",
    label: "Buscar",
  },
};

/**
 * Widths that show each button layout: the icon alone below mobile-lg
 * (480px), the text from there up. The small button shows the icon at every
 * width.
 */
export const layoutWidths = [320, 768, 1280];
export const viewportAt = (width) => ({ width, height: 900 });

export const before = "#before-search";
export const after = "#after-search";
export const example = (page) => page.locator("#search-example");
export const field = (page) => page.locator(".usa-search input");
export const submit = (page) => page.locator(".usa-search button");

/** The field entries of each submission the consumer script recorded. */
export const submissions = (page) =>
  page.evaluate(() => window.searchSubmissions);

/** Types a query into the field, so a submission carries a known value. */
export async function typeQuery(page, query = "tax forms") {
  await field(page).fill(query);
  return [["search", query]];
}

/** Exactly `expected` submissions have been recorded, in order. */
export async function expectSubmissions(page, expected, description) {
  expect(await submissions(page), description).toEqual(expected);
}

/**
 * Scenario: at each layout width, count the buttons exposed with the
 * story's word as their exact name.
 * Expected: exactly one, so the text and the icon alt never both name it and
 * never both go missing.
 */
export async function expectButtonNamedOnce(page, variant) {
  const { label } = stories[variant];
  for (const width of layoutWidths) {
    await page.setViewportSize(viewportAt(width));
    expect(
      await page.getByRole("button", { name: label, exact: true }).count(),
      `Buttons named "${label}" at ${width}px`,
    ).toBe(1);
  }
}

/**
 * The layout widths at which each English story's button shows the search
 * icon rather than its text.
 */
export const iconWidths = { default: [320], big: [320], small: layoutWidths };

/**
 * Focuses the control before the form and presses Tab `steps` times: once
 * reaches the field, twice the button.
 */
export async function tabFromBefore(page, steps) {
  await page.locator(before).focus();
  for (let step = 0; step < steps; step += 1) await page.keyboard.press("Tab");
}
