import { expectBlockTextFits } from "#support/layout.mjs";

/**
 * Text in the innermost grid columns of the consumer grid and gaps examples.
 * Outer columns that hold a nested grid are excluded: they contain other
 * cells.
 */
export const cellText =
  '[class*="grid-col"]:not(:has([class*="grid-col"])) > p';

/**
 * The documentation page renders its sidenav twice and CSS shows one: the
 * first beside the main content from the desktop breakpoint, the second below
 * it on smaller screens.
 */
const documentationMain = "#main-content > :is(h1, h2, h3, h4, p)";
export const documentationText = {
  small: `${documentationMain}, .usa-layout-docs__sidenav.desktop\\:display-none a`,
  desktop: `${documentationMain}, .usa-layout-docs__sidenav.desktop\\:grid-col-3 a`,
};

/**
 * The text fit check of #support/layout.mjs `expectBlockTextFits`, naming the
 * layout grid page in its scrolling failure message.
 */
export const expectGridTextFits = (page, options) =>
  expectBlockTextFits(page, { noun: "Layout grid", ...options });
