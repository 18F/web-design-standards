import { capturePage } from "#support/pixels.mjs";
import {
  expectCirclesClearOfText,
  expectStepsFit,
} from "#components/usa-process-list/fit.mjs";
import { expectNumbersPainted } from "#components/usa-process-list/paint.mjs";

/**
 * The steps fit without horizontal scrolling, clipping or overlap, every
 * number circle stays inside the viewport and clear of the text, and every
 * number is painted inside its circle. `capture` is passed to
 * expectNumbersPainted.
 */
export async function expectStepsReadable(page, capture = capturePage) {
  await expectStepsFit(page);
  await expectCirclesClearOfText(page);
  await expectNumbersPainted(page, capture);
}
