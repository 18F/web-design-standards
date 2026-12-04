import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedProcessList } =
  createZoomDriver({
    name: "process-list",
    labelSelector: ".usa-process-list__heading",
  });
