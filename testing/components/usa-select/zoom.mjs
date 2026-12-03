import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedSelect } =
  createZoomDriver({
    name: "select",
    labelSelector: ".usa-label",
  });
