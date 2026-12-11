import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedCheckbox } =
  createZoomDriver({
    name: "checkbox",
    labelSelector: ".usa-checkbox__label",
  });
