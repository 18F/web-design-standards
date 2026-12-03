import {
  expectFocusPaintedThroughLinks,
  expectPaintContrast,
} from "#support/color.mjs";
import {
  alertBody,
  alerts,
  links,
  viewports,
} from "#components/usa-site-alert/site-alert.mjs";

// The CSS that hides the status icon, which is the alert body's ::before.
const hideIcon = `${alertBody}::before { visibility: hidden !important; }`;

/**
 * Scenario: at 1280px and at 320px, Tab from the sentinel before the site
 * alert through every link, comparing screenshots before and after each Tab.
 * Expected: every link paints its focus ring color on all four sides of each
 * line it fills, since a link that wraps at 320px gets a ring per line. Each
 * failure starts with the viewport width.
 */
export async function expectFocusPaintedOnEveryLink(page, variant) {
  await expectFocusPaintedThroughLinks(page, alerts[variant].links, viewports, {
    walk: { name: "site-alert", selector: links },
    paint: async () => ({ eachLine: true }),
  });
}

/**
 * Scenario: hide the status icon and compare the pixels.
 * Expected: the icon is painted and contrasts at least 3:1 with the alert's
 * fill behind it.
 */
export async function expectIconPainted(page) {
  await expectPaintContrast(
    page,
    page.locator(alertBody),
    hideIcon,
    "Status icon",
  );
}
