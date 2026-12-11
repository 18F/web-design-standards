import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedInputPrefixSuffix,
} = createZoomDriver({
  name: "input-prefix-suffix",
  labelSelector: ".usa-label",
});
