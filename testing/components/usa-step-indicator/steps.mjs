import { narrowViewport } from "#support/layout.mjs";

export const segments = ".usa-step-indicator__segment";
export const labels = ".usa-step-indicator__segment-label";
/** The heading's step number, step total and step label, each shown text. */
export const headingParts =
  ".usa-step-indicator__current-step, .usa-step-indicator__total-steps, .usa-step-indicator__heading-text";

/**
 * The steps each story shows, in order, with the status its data gives each.
 * Every story but the short one has the same five steps with the third
 * current; the short story has three with the second current. The no-labels
 * stories keep the labels in their data, but their modifier hides them.
 */
const fiveSteps = [
  { label: "Personal information", status: "complete" },
  { label: "Household status", status: "complete" },
  { label: "Supporting documents", status: "current" },
  { label: "Signature", status: "incomplete" },
  { label: "Review and submit", status: "incomplete" },
];
const threeSteps = [
  { label: "Personal information", status: "complete" },
  { label: "Household status", status: "current" },
  { label: "Supporting documents", status: "incomplete" },
];

/**
 * Each variant's steps, whether its labels show at the tablet width (640px)
 * and up, whether it draws numbered counters there, and whether it centers
 * its labels and counters on each segment.
 */
const story = (
  steps,
  { labeled = true, counters = false, centered = false },
) => ({
  steps,
  labeled,
  counters,
  centered,
});
export const examples = {
  default: story(fiveSteps, {}),
  "center-counters-sm": story(fiveSteps, { counters: true, centered: true }),
  "center-counters": story(fiveSteps, { counters: true, centered: true }),
  "center-no-labels": story(fiveSteps, { labeled: false, centered: true }),
  center: story(fiveSteps, { centered: true }),
  "counters-sm": story(fiveSteps, { counters: true }),
  counters: story(fiveSteps, { counters: true }),
  "no-labels": story(fiveSteps, { labeled: false }),
  short: story(threeSteps, {}),
};

/**
 * Whether the viewport reaches the tablet width (640px), where labels,
 * counters and taller bars appear.
 */
export const isWide = (page) => page.evaluate(() => window.innerWidth >= 640);

/** The 1-based position of the variant's current step. */
export const currentPosition = (variant) =>
  examples[variant].steps.findIndex(({ status }) => status === "current") + 1;

/**
 * The text a screen reader reaches in a step's label: the label, then
 * "completed" or "not completed" from the visually hidden status text, and
 * nothing more for the current step.
 */
const statusText = {
  complete: "completed",
  incomplete: "not completed",
};
export const spokenLabel = ({ label, status }) =>
  statusText[status] ? `${label} ${statusText[status]}` : label;

/**
 * The heading's text: the visually hidden "Step", the current step's
 * position, "of" the step count, then the current step's label.
 */
export function expectedHeading(variant) {
  const { steps } = examples[variant];
  const position = currentPosition(variant);
  return `Step ${position} of ${steps.length} ${steps[position - 1].label}`;
}

/** Runs `check` at 1280px, then again at 320px, where labels are hidden. */
export async function inBothLayouts(page, check) {
  await check();
  await page.setViewportSize(narrowViewport);
  await check();
}
