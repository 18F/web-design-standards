import { createZoomDriver } from "#support/zoom/driver.mjs";

export const { expectActualZoom, openZoomed: openZoomedSideNavigation } =
  createZoomDriver({
    name: "side-navigation",
    labelSelector: ".usa-sidenav a",
  });
