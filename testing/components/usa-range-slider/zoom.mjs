import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedRangeSlider } =
  createZoomDriver({
    name: "range-slider",
    labelSelector: ".usa-label",
  });
