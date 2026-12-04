import { expect } from "vitest";
import { desktopContext } from "./isolation.mjs";

// Scrolls `locator` into view if needed and clicks the middle of its box with
// the real mouse, which reaches a disabled control that `locator.click()`
// would wait on.
export async function clickCenter(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  expect(box, `Target ${locator} must be rendered`).not.toBeNull();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

// Expects the control matching the CSS `selector` to lie wholly inside
// `viewport`, by default the desktop context's, before any scrolling, then
// clicks its center with clickCenter. A failure names the edge outside.
export async function clickCenterInViewport(
  page,
  selector,
  { viewport = desktopContext.viewport } = {},
) {
  const box = await page.locator(selector).boundingBox();
  expect(box, `${selector} box`).not.toBeNull();
  expect(box.x, `${selector} left edge`).toBeGreaterThanOrEqual(0);
  expect(box.y, `${selector} top edge`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${selector} right edge`).toBeLessThanOrEqual(
    viewport.width,
  );
  expect(box.y + box.height, `${selector} bottom edge`).toBeLessThanOrEqual(
    viewport.height,
  );
  await clickCenter(page, page.locator(selector));
}

// Presses the real mouse on the middle of `locator`, runs `pending` to check
// nothing happened yet, then releases on the target or, when `outside`, at
// the page corner.
export async function pressAndRelease(page, locator, outside, pending) {
  const box = await locator.boundingBox();
  expect(box, `Target ${locator} must be rendered`).not.toBeNull();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await pending();
  if (outside) await page.mouse.move(1, 1);
  await page.mouse.up();
}

// Expects exactly one textbox named with each visible label in `fields`, and
// every button `buttons` resolves to that shows text to have an accessible
// name containing that text. The name follows accessible name order: the text
// of the elements aria-labelledby references, then aria-label, then the text.
export async function expectLabelsInNames(page, { fields, buttons }) {
  for (const name of fields)
    expect(
      await page.getByRole("textbox", { name }).count(),
      `Fields named with "${name}"`,
    ).toBe(1);
  const problems = await buttons.evaluateAll((elements) =>
    elements.flatMap((button) => {
      const visible = button.innerText.replace(/\s+/g, " ").trim();
      const labelledBy = (button.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => button.ownerDocument.getElementById(id)?.textContent ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      const name =
        labelledBy || button.getAttribute("aria-label")?.trim() || visible;
      return visible && !name.includes(visible)
        ? [`"${name}" lacks "${visible}"`]
        : [];
    }),
  );
  expect(problems, `Problems: ${problems.join("; ")}`).toEqual([]);
}
