import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedTooltip,
} = createZoomDriver({
  name: "tooltip",
  labelSelector: ".usa-tooltip__trigger",
});
