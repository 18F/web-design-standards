import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedBreadcrumb } =
  createZoomDriver({
    name: "breadcrumb",
    labelSelector: ".usa-breadcrumb a",
  });
