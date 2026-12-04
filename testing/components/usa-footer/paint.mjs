import { expect } from "vitest";
import {
  expectBorderContrast,
  expectPaintContrast,
  paintRemovedBy,
  solidColors,
} from "#support/color.mjs";
import {
  expectSectionState,
  sectionButtons,
  signupField,
  socialLinks,
} from "#components/usa-footer/footer.mjs";

// The CSS that removes one graphic, for the paint and contrast checks.
const hideChevron =
  ".usa-footer__primary-link--button::before { visibility: hidden !important; }";
const hideSocialIcon =
  ".usa-social-link__icon { visibility: hidden !important; }";

// How much longer one side of the chevron's painted box is than the other:
// the closed navigate_next icon is 12 by 7.4 units, the open expand_more icon
// 7.4 by 12.
const chevronAspect = 1.3;

/**
 * The way the section chevron in `button` points, from the box its painted
 * pixels fill: "right" when taller than wide, "down" when wider than tall.
 */
async function chevronDirection(page, button) {
  const { points } = await paintRemovedBy(page, button, hideChevron);
  expect(
    points.length,
    "The section chevron must be painted",
  ).toBeGreaterThanOrEqual(20);
  const span = (axis) => {
    const values = points.map((point) => point[axis]);
    return Math.max(...values) - Math.min(...values) + 1;
  };
  const [width, height] = [span(0), span(1)];
  if (height >= width * chevronAspect) return "right";
  if (width >= height * chevronAspect) return "down";
  return `unrecognized ${width}x${height}`;
}

/**
 * Waits until the image that masks the chevron in `button` has loaded and a
 * frame has painted since. The browser requests each chevron image only once
 * a button shows it, so a screenshot taken straight after the script builds
 * the buttons, or after a section first opens, can miss the chevron.
 */
async function chevronLoaded(button) {
  await button.evaluate(async (element) => {
    const style = getComputedStyle(element, "::before");
    const url = `${style.maskImage} ${style.webkitMaskImage}`.match(
      /url\("([^"]+)"\)/,
    )?.[1];
    if (!url) return;
    const image = new window.Image();
    image.src = url;
    await image.decode();
    await new Promise((resolve) =>
      window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)),
    );
  });
}

/**
 * The chevron in a closed, or open, section button contrasts 3:1 with the
 * button and points right, or down, so shape alone tells the states apart.
 */
async function expectChevron(page, button, expanded) {
  const state = expanded ? "an open" : "a closed";
  await expectSectionState(page, button, expanded);
  await chevronLoaded(button);
  await expectPaintContrast(
    page,
    button,
    hideChevron,
    `Chevron on ${state} section button`,
    { glyph: true },
  );
  expect(
    await chevronDirection(page, button),
    `Direction of the chevron on ${state} section button`,
  ).toBe(expanded ? "down" : "right");
}

/**
 * Clicks each mobile big footer section open and closed again, checking its
 * chevron in both states. The pointer then moves off the footer, so hover
 * styles stay out of the screenshots.
 */
export async function expectChevronsShowState(page) {
  const buttons = await sectionButtons(page).all();
  expect(buttons.length, "Section buttons").toBe(4);
  for (const button of buttons) {
    await expectChevron(page, button, false);
    await button.click();
    await page.mouse.move(0, 0);
    await expectChevron(page, button, true);
    await button.click();
    await page.mouse.move(0, 0);
  }
}

/** Each social link's icon contrasts 3:1 with the link's fill. */
export async function expectSocialIconsContrast(page) {
  const links = await page.locator(socialLinks).all();
  expect(links.length, "Social links").toBe(5);
  for (const [index, link] of links.entries())
    await expectPaintContrast(
      page,
      link,
      hideSocialIcon,
      `Icon in social link ${index + 1}`,
    );
}

/**
 * The sign-up field's border contrasts 3:1 with the sign-up form around it.
 * Both colors are computed, so they hold under forced colors, where a border
 * made transparent is painted in a system color again.
 */
export async function expectFieldBorderContrast(page) {
  const { background } = await solidColors(page.locator(".usa-sign-up"));
  await expectBorderContrast(page.locator(signupField), {
    against: background,
  });
}
