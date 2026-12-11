import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedIcon } =
  createZoomDriver({
    name: "icon",
    labelSelector: ".usa-icon",
  });
