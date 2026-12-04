import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedTextInput,
} = createZoomDriver({
  name: "text-input",
  labelSelector: 'label[for="input-type-text"]',
});
