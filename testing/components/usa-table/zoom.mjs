import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedTable } =
  createZoomDriver({
    name: "table",
    labelSelector: ".usa-table th",
  });
