import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedMemorableDate,
} = createZoomDriver({
  name: "memorable-date",
  labelSelector: 'label[for="memorable-date-day"]',
});
