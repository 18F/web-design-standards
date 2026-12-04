// Styles that hide one part of the header's paint, for paintRemovedBy and
// expectPaintContrast in #support/color.mjs to measure.
export const hideCurrentBar =
  ".usa-nav__primary > li > :is(a, button)::after { display: none !important; }";
export const hideChevrons =
  ".usa-nav__primary button[aria-expanded] span::after { display: none !important; }";
// Forced colors swap the close image for a masked ::before icon.
export const hideCloseIcon =
  ".usa-nav__close img, .usa-nav__close::before { visibility: hidden !important; }";
