import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedLayoutGrid } =
  createZoomDriver({
    name: "layout-grid",
    labelSelector: "main p",
  });
