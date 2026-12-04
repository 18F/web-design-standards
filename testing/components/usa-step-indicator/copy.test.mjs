import { describe } from "vitest";
import { test, expect } from "#components/usa-step-indicator/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  currentPosition,
  examples,
  expectedHeading,
  labels,
  spokenLabel,
} from "#components/usa-step-indicator/steps.mjs";

const text = async (locator) => normalizeSpace(await locator.textContent());
const heading = (page) => page.locator(".usa-step-indicator__heading");

/**
 * Asserts that each step label reads its step's name followed by the
 * visually hidden "completed" or "not completed" (nothing for the current
 * step), that the heading's hidden lead-in reads "Step" and its total reads
 * "of" the step count, and that the heading's counter reads "Step", the
 * current step's position, then "of" the step count.
 */
async function expectShippedWording(page, variant) {
  const { steps } = examples[variant];
  const items = await page.locator(labels).all();
  expect(items.length, "Step labels").toBe(steps.length);
  for (const [index, item] of items.entries())
    expect(await text(item), `Step ${index + 1} label`).toBe(
      spokenLabel(steps[index]),
    );
  const counter = heading(page).locator(".usa-step-indicator__heading-counter");
  expect(await text(counter.locator("> .usa-sr-only")), "Heading lead-in").toBe(
    "Step",
  );
  expect(
    await text(counter.locator(".usa-step-indicator__total-steps")),
    "Heading step total",
  ).toBe(`of ${steps.length}`);
  expect(await text(counter), "Heading counter").toBe(
    `Step ${currentPosition(variant)} of ${steps.length}`,
  );
}

/**
 * Asserts that the whole heading reads "Step", the current step's position,
 * "of" the step count, then the current step's name.
 */
async function expectHeadingWording(page, variant) {
  expect(await text(heading(page)), "Heading").toBe(expectedHeading(variant));
}

describe("default variant", () => {
  test(
    "[SI-C01] The step labels, status words and heading carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openStepIndicator }) => {
      await openStepIndicator("default");
      await expectShippedWording(page, "default");
      await expectHeadingWording(page, "default");
    },
  );
});

describe("short variant", () => {
  /**
   * The template writes the literal text Supporting documents as the heading
   * text whichever step is current, so the heading's label is left to the
   * heading check and only its counter is pinned here.
   * Scenario: the three-step story with Household status current.
   * Expected: the labels read Personal information completed, Household
   * status and Supporting documents not completed, and the heading's counter
   * reads Step 2 of 3.
   * Source: https://github.com/uswds/uswds/blob/develop/packages/usa-step-indicator/src/usa-step-indicator.twig
   */
  test(
    "[SI-C01] The step labels, status words and heading counter carry the shipped wording",
    { tags: ["reviewed-copy"] },
    async ({ page, openStepIndicator }) => {
      await openStepIndicator("short");
      await expectShippedWording(page, "short");
    },
  );
});
