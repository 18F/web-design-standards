import { fontsSettled } from "#support/isolation.mjs";
import {
  expectEachTextContrast,
  expectEdgeContrast,
  expectFocusPaintedOnFocused,
  expectFocusRingContrast,
  expectTextContrast,
  expectUnderlinePainted,
  rgb,
} from "#support/color.mjs";
import { expectForcedColorsApplied } from "#support/forced-colors.mjs";
import { capture, unfocusedShot } from "#support/pixels.mjs";
import { expectFocusOn } from "#support/focus.mjs";
import {
  expectListOpen,
  linkNames,
  linksFor,
  tabToToggle,
  toggle,
} from "#components/usa-language-selector/assertions.mjs";

/**
 * Wider than the 4px ring at its 4px offset plus the two pixels beyond it
 * that expectFocusRingContrast samples.
 */
const cropMargin = 10;

/**
 * The focused element's box plus the margin, inside the viewport. Unlike
 * focusCrop, a 240px link is not capped, so every side of its ring is in the
 * image.
 */
async function focusedCrop(page) {
  return page.evaluate((margin) => {
    const box = document.activeElement.getBoundingClientRect();
    const x = Math.max(0, Math.floor(box.x - margin));
    const y = Math.max(0, Math.floor(box.y - margin));
    return {
      x,
      y,
      width: Math.min(window.innerWidth, Math.ceil(box.right + margin)) - x,
      height: Math.min(window.innerHeight, Math.ceil(box.bottom + margin)) - y,
    };
  }, cropMargin);
}

/**
 * Every prevalent color next to the focused element's ring, inside and
 * outside, contrasts 3:1 with it. The unfocused image is the same crop with
 * every outline hidden, so a neighbor's ring cannot pass for this one.
 */
export async function expectFocusedRingContrast(page) {
  const { color, description } = await page.evaluate(() => ({
    color: getComputedStyle(document.activeElement).outlineColor,
    description: document.activeElement.textContent.trim().replace(/\s+/g, " "),
  }));
  const clip = await focusedCrop(page);
  const style = await page.addStyleTag({
    content: "*, *::before, *::after { outline-style: none !important; }",
  });
  const before = await capture(page, clip);
  await style.evaluate((element) => element.remove());
  const after = await capture(page, clip);
  try {
    expectFocusRingContrast(before, after, rgb(color));
  } catch (error) {
    error.message = `"${description}": ${error.message}`;
    throw error;
  }
}

/**
 * Scenario: under forced colors, check that the browser substitutes system
 * colors, then read the button and, for a list story, open the list with the
 * keyboard and Tab through each link.
 * Expected: a boxed button keeps a 3:1 edge against the page and an unstyled
 * one its underline, all text stays at least 4.5:1, and focus paints a ring
 * on the button and on each link.
 */
export async function expectForcedColorsKeepSelector(page, { boxed }) {
  await expectForcedColorsApplied(page);
  const button = toggle(page);
  const buttonName = (await button.textContent()).trim();
  if (boxed)
    await expectEdgeContrast(page, button, buttonName, {
      neighbors: ".usa-button",
    });
  else await expectUnderlinePainted(page, button, buttonName);
  await expectTextContrast(button, { state: "forced colors" });
  let before = await unfocusedShot(page);
  await tabToToggle(page);
  await expectFocusPaintedOnFocused(page, before);
  if (!(await button.getAttribute("aria-controls"))) return;
  await page.keyboard.press("Enter");
  await expectListOpen(button, true);
  await fontsSettled(page);
  const links = await linksFor(button);
  await expectEachTextContrast(links, {
    state: "forced colors",
    minimumCount: linkNames.length,
  });
  for (const [index, name] of linkNames.entries()) {
    before = await unfocusedShot(page);
    await page.keyboard.press("Tab");
    await expectFocusOn(page, links.nth(index), name);
    await expectFocusPaintedOnFocused(page, before);
  }
}
