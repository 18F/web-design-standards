import { createZoomDriver } from "#support/zoom/driver.mjs";
import { preparePage } from "#components/usa-file-input/files.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedFileInput,
} = createZoomDriver({
  name: "file-input",
  labelSelector: ".usa-label",
  preparePage,
});
