import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedPagination } =
  createZoomDriver({
    name: "pagination",
    labelSelector: ".usa-pagination__button",
  });
