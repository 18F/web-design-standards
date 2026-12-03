import { createZoomDriver } from "#support/zoom/driver.mjs";
import {
  contextOptions,
  preparePage,
} from "#components/usa-date-picker/clock.mjs";

export const { expectActualZoom, openZoomed: openZoomedDatePicker } =
  createZoomDriver({
    name: "date-picker",
    labelSelector: "#appointment-date-label",
    contextOptions,
    preparePage,
  });

/** Markup for 28 calendar date buttons on a test-only page. */
export const dateButtons = Array.from(
  { length: 28 },
  (_, index) =>
    `<button class="usa-date-picker__calendar__date">${index + 1}</button>`,
).join("");
