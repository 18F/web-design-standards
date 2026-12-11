import {
  expectEachTextContrast,
  expectFocusPaintedThroughLinks,
  expectPaintContrast,
  expectTextContrast,
  expectUnderlinePainted,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { desktopContext } from "#support/isolation.mjs";
import { narrowViewport } from "#support/layout.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  alertLinks,
  alerts,
  alertText,
  exampleLinks,
  hideIcon,
  textCount,
} from "#components/usa-alert/alerts.mjs";

/** The desktop and narrow viewports, 1280px and 320px wide. */
export const viewports = [desktopContext.viewport, narrowViewport];

/**
 * Scenario: at each of `sizes` (1280px and 320px by default), Tab from the
 * sentinel before the example through every link, comparing screenshots
 * before and after each Tab.
 * Expected: every link paints its focus ring color on all four sides. A link
 * wrapped over several lines shows the ring across both ends of each line,
 * above the first and below the last, as the `lineEnds` option of
 * expectFocusPaintedOnFocused checks. Each failure starts with its viewport
 * width.
 */
export async function expectFocusPaintedOnEveryLink(
  page,
  variant,
  sizes = viewports,
) {
  await expectFocusPaintedThroughLinks(page, alerts[variant].links, sizes, {
    walk: { name: "alert", selector: exampleLinks },
    paint: async () => ({ lineEnds: true }),
  });
}

/**
 * Scenario: with the pointer away from the alert, read the color of the
 * alert's heading, text, list and link against the alert's background.
 * Expected: each contrasts at least 4.5:1, or 3:1 for the heading, which is
 * large bold text. `state` names the state in failure messages.
 */
export async function expectAlertTextContrast(page, variant, state = "idle") {
  await page.mouse.move(0, 0);
  await expectEachTextContrast(page.locator(`${alertText}, ${alertLinks}`), {
    largeText: true,
    minimumCount: textCount(variant) + 1,
    state,
  });
}

/**
 * Scenario: hover the alert's link.
 * Expected: its text still contrasts at least 4.5:1 with the alert's
 * background.
 */
export async function expectHoveredLinkContrast(page) {
  const link = page.locator(alertLinks);
  await link.hover();
  await expectTextContrast(link, { state: "hovered" });
  await page.mouse.move(0, 0);
}

/**
 * Scenario: screenshot the alert's link idle, then hovered, and find the
 * widest row of ink under its text.
 * Expected: in both states one row covers at least 80% of the text width:
 * an underline, so the link is told apart from the text around it without
 * relying on color.
 */
export async function expectLinkUnderlined(page) {
  const link = page.locator(alertLinks);
  const name = `"${normalizeSpace(await link.textContent())}"`;
  await page.mouse.move(0, 0);
  await expectUnderlinePainted(page, link, name);
  await link.hover();
  await expectUnderlinePainted(page, link, `${name} (hovered)`);
  await page.mouse.move(0, 0);
}

/**
 * Scenario: screenshot the alert's body with and without its type icon.
 * Expected: the icon paints at least 20 pixels, and its color contrasts at
 * least 3:1 with the alert's background behind it.
 */
export async function expectIconContrast(page, variant) {
  await expectPaintContrast(
    page,
    page.locator(".usa-alert__body"),
    hideIcon,
    `The ${alerts[variant].type} icon`,
  );
}

/**
 * Scenario: with forced colors emulated, read the alert's text colors, look
 * for the link's underline and Tab through every link at 1280px and 320px.
 * Expected: forced colors apply, the text still meets its contrast minimum,
 * the link keeps its underline, and every link paints its focus ring on all
 * four sides, line by line where a link wraps.
 */
export async function expectForcedColorsKeepTextAndFocus(page, variant) {
  await expectForcedColorsApplied(page);
  await expectAlertTextContrast(page, variant, "forced colors");
  await expectLinkUnderlined(page);
  await expectFocusPaintedOnEveryLink(page, variant);
}

/**
 * Scenario: with forced colors emulated, screenshot the alert's body with and
 * without its type icon.
 * Expected: forced colors apply, and the icon is still painted at 3:1 or more
 * against the forced background.
 */
export async function expectForcedColorsKeepIcon(page, variant) {
  await expectForcedColorsApplied(page);
  await expectIconContrast(page, variant);
}
