import {
  expectFocusPaintedOnFocused,
  expectFocusRingContrastOnFocused,
  expectFocusRingPainted,
} from "#support/color.mjs";
import { longLabels, walkFooter } from "#components/usa-footer/footer.mjs";

// The number of lines an inline link's text wraps onto.
const lineCount = (locator) =>
  locator.evaluate((element) => element.getClientRects().length);

/**
 * Scenario: Tab from the sentinel through every control in `variant`,
 * comparing screenshots before and after each Tab. `collapsed` gives the
 * mobile big footer, opening each section as Tab reaches its button. `kinds`
 * limits the check to the controls of those kinds; Tab still passes through
 * the rest.
 * Expected: each checked control paints its focus ring color on all four
 * sides. A long link that wraps paints one ring around each line, so it is
 * held to a ring visible on each side of its box instead.
 */
export async function expectFocusPaintedOnEveryControl(
  page,
  variant,
  { collapsed = false, kinds } = {},
) {
  await walkFooter(
    page,
    variant,
    async (index, { kind, label }, before) => {
      if (kinds && !kinds.includes(kind)) return;
      const focused = page.locator(":focus");
      if (longLabels.includes(label) && (await lineCount(focused)) > 1)
        await expectFocusRingPainted(page, focused);
      else await expectFocusPaintedOnFocused(page, before);
    },
    { collapsed, unfocusedShots: true },
  );
}

/**
 * Scenario: Tab from the sentinel through every control in `variant`,
 * sampling the pixels just inside and just outside the focus ring of each
 * control whose kind is one of `kinds`.
 * Expected: each of those rings contrasts at least 3:1 with both.
 */
export async function expectFocusRingContrastOn(
  page,
  variant,
  kinds,
  { collapsed = false } = {},
) {
  await walkFooter(
    page,
    variant,
    async (index, { kind }) => {
      if (kinds.includes(kind)) await expectFocusRingContrastOnFocused(page);
    },
    { collapsed },
  );
}
