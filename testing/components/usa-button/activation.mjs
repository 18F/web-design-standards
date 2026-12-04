import {
  activationRecords,
  expectEnterActivatesEach,
  expectMouseActivatesEachOnRelease,
  expectSpaceActivatesEach,
} from "#support/activation.mjs";
import {
  enabledSelector,
  tabByLabel,
} from "#components/usa-button/assertions.mjs";

/**
 * The click and submission recorders the button and button group fixtures'
 * consumer scripts install as window.buttonClicks and
 * window.buttonSubmissions.
 */
export const records = activationRecords({
  clicks: "buttonClicks",
  submissions: "buttonSubmissions",
});
export const { clicks, submissions, followedLink } = records;

/**
 * Test-only state reset between activations: clears the records and drops the
 * fragment a previous link activation added, so the next one is observable.
 */
export const resetRecords = records.reset;

export const enabledLabels = (page) =>
  page
    .locator(enabledSelector)
    .evaluateAll((elements) =>
      elements.map((element) => element.textContent.trim()),
    );

/**
 * The enabled buttons and link buttons, reached by label from the sentinel,
 * for the shared activation drivers.
 */
export const enabledControls = {
  selector: enabledSelector,
  tab: tabByLabel,
  records,
};

/** expectEnterActivatesEach over the enabled buttons. */
export const expectEnterActivatesEachButton = (page) =>
  expectEnterActivatesEach(page, { ...enabledControls, noun: "buttons" });

/** expectSpaceActivatesEach over the enabled buttons. */
export const expectSpaceActivatesEachButton = (page) =>
  expectSpaceActivatesEach(page, { ...enabledControls, noun: "buttons" });

/** expectMouseActivatesEachOnRelease over the enabled controls. */
export const expectMouseActivatesOnRelease = (page) =>
  expectMouseActivatesEachOnRelease(page, {
    selector: enabledSelector,
    records,
  });
