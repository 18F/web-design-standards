import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedButtonGroup,
} = createZoomDriver({
  name: "button-group",
  labelSelector: ".usa-button",
});
