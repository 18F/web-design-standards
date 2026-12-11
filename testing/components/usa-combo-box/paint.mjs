import { expect } from "vitest";
import { expectIconButtonPaint } from "#support/color.mjs";

/**
 * The toggle chevron or clear X passes the icon button paint check in
 * `#support/color.mjs`: at least 3:1 contrast against its background and
 * pixels that form the expected shape. The shipped icons are single-path SVGs
 * with no fill, so they paint black. Forced colors paints the mask instead.
 */
export async function expectIconPaint(page, button) {
  const shape = await button.evaluate((element) =>
    element.classList.contains("usa-combo-box__toggle-list")
      ? "chevron-down"
      : element.classList.contains("usa-combo-box__clear-input")
        ? "x"
        : null,
  );
  expect(
    shape,
    "Measured button must be a shipped combo box icon",
  ).not.toBeNull();
  await expectIconButtonPaint(page, button, { shape, label: "combo icon" });
}
