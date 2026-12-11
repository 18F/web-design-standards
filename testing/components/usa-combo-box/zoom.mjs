import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedComboBox,
} = createZoomDriver({
  name: "combo-box",
  labelSelector: "#combo-box-example label",
});
