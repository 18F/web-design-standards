import { createZoomDriver } from "#support/zoom/driver.mjs";

export const {
  expectActualZoom,
  expectZoomUnchanged,
  openZoomed: openZoomedCharacterCount,
} = createZoomDriver({
  name: "character-count",
  labelSelector: 'label[for="with-hint-input"]',
});
