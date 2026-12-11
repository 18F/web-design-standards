import { expectFieldContentFits } from "#components/usa-date-picker/fit.mjs";

const surroundingText = [
  "main h1",
  "#before-date-range-picker",
  "#event-date-start-label",
  "#event-date-start-hint",
  "#event-date-end-label",
  "#event-date-end-hint",
  "#after-date-range-picker",
];
const fieldControls = ["start", "end"].flatMap((side) =>
  [".usa-date-picker__external-input", ".usa-date-picker__button"].map(
    (part) => `.usa-date-range-picker__range-${side} ${part}`,
  ),
);

/**
 * The heading, sentinels, both labels, hints, fields and toggles fit the
 * viewport, each date fits its field and, with both calendars closed, the page
 * does not scroll horizontally.
 */
export const expectFieldsFit = (page) =>
  expectFieldContentFits(page, {
    text: surroundingText,
    controls: fieldControls,
  });
