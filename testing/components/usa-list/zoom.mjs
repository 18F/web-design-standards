import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedList } =
  createZoomDriver({
    name: "list",
    labelSelector: ".usa-list li",
  });
