import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedCollection } =
  createZoomDriver({
    name: "collection",
    labelSelector: ".usa-collection__heading a",
  });
