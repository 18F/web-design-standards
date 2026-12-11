import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedTimePicker,
} = createZoomDriver({
  name: "time-picker",
  labelSelector: "#time-picker-example label",
});
