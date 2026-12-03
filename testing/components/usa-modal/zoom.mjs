import { createZoomDriver } from "#support/zoom/driver.mjs";

/**
 * The heading's computed font size shows that zoom reached the dialog.
 * Responsive breakpoints may shrink the heading's CSS font size, so DPR shows
 * the text growth.
 */
export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedModal,
} = createZoomDriver({
  name: "modal",
  labelSelector: ".usa-modal__heading",
  labelScales: false,
});
