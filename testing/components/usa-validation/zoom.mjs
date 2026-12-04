import { createZoomDriver } from "#support/zoom/driver.mjs";

/**
 * The field's label keeps one font size at every width, so it shows the zoom
 * factor in both stories.
 */
export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedValidation,
} = createZoomDriver({ name: "validation", labelSelector: ".usa-label" });
