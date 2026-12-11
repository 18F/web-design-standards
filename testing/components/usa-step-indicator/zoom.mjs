import { createZoomDriver } from "#support/zoom/driver.mjs";

/**
 * The indicator's own font size (1.06rem) does not change at the tablet
 * breakpoint, so its growth shows the zoom reached the component.
 */
export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedStepIndicator,
} = createZoomDriver({
  name: "step-indicator",
  labelSelector: ".usa-step-indicator",
});
