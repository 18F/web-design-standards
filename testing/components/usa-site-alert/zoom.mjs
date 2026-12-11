import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedSiteAlert,
} = createZoomDriver({
  name: "site-alert",
  labelSelector: ".usa-site-alert a",
});
