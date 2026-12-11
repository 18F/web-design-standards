import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedRadio } =
  createZoomDriver({
    name: "radio",
    labelSelector: ".usa-radio__label",
  });
