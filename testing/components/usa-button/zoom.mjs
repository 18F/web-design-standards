import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedButton,
} = createZoomDriver({
  name: "button",
  labelSelector: ".usa-button",
});
