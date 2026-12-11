import { expect } from "vitest";
import {
  expectFieldsAndTextFit,
  expectTextUnclipped,
} from "#support/layout.mjs";
import { input, openCalendar } from "#components/usa-date-picker/calendar.mjs";

const fieldText = [
  "main h1",
  "#before-date-picker",
  "#appointment-date-label",
  "#appointment-date-hint",
  "#after-date-picker",
];
const fieldControls = [
  ".usa-date-picker__external-input",
  ".usa-date-picker__button",
];

/**
 * The heading, sentinels, labels, hints, fields and toggles fit the viewport,
 * each date text fits its field and, with every calendar closed, the page does
 * not scroll horizontally. `text` and `controls` name the surrounding text and
 * the field controls; they default to the date picker's.
 */
export async function expectFieldContentFits(
  page,
  { text = fieldText, controls = fieldControls } = {},
) {
  await expectFieldsAndTextFit(page, {
    text,
    controls,
    fields: input,
    overlay: openCalendar,
    noun: "date",
  });
}

/**
 * The calendar shell and navigation controls stay in the zoomed viewport. A
 * choice grid may need horizontal travel only when its own visible,
 * user-scrollable descendant can bring every overflowed choice into view.
 * Scrolling the entire page to recover an offscreen calendar is not a
 * two-dimensional-grid exception.
 */
async function expectCalendarHorizontalReachability(
  page,
  calendar,
  choiceSelector,
) {
  const audit = await calendar.evaluate((root, choice) => {
    const problems = [];
    const overflowedChoices = [];
    const shell = root.getBoundingClientRect();
    const shellLeft = shell.left + window.scrollX;
    const shellRight = shell.right + window.scrollX;
    if (
      shell.width < 1 ||
      shell.height < 1 ||
      shellLeft < -1 ||
      shellRight > window.innerWidth + 1
    ) {
      problems.push(
        `calendar shell outside viewport: ${shellLeft}, ${shellRight}`,
      );
    }
    const buttons = [...root.querySelectorAll("button")];
    for (const [index, button] of buttons.entries()) {
      const box = button.getBoundingClientRect();
      const style = window.getComputedStyle(button);
      if (
        box.width < 1 ||
        box.height < 1 ||
        style.display === "none" ||
        style.visibility !== "visible" ||
        Number(style.opacity) < 0.01
      ) {
        problems.push(`calendar button ${index + 1} is not visible`);
        continue;
      }
      const left = box.left + window.scrollX;
      const right = box.right + window.scrollX;
      const outsideViewport = left < -1 || right > window.innerWidth + 1;
      let scrollableGrid = false;
      let clippedWithoutScroll = false;
      let outsideCalendarShell = false;
      for (
        let ancestor = button.parentElement;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        const ancestorStyle = window.getComputedStyle(ancestor);
        const ancestorBox = ancestor.getBoundingClientRect();
        const outsideAncestor =
          box.left < ancestorBox.left - 1 || box.right > ancestorBox.right + 1;
        if (!outsideAncestor) {
          if (ancestor === root) break;
          continue;
        }
        if (ancestor === root) outsideCalendarShell = true;
        if (["hidden", "clip"].includes(ancestorStyle.overflowX))
          clippedWithoutScroll = true;
        if (
          ancestor !== root &&
          ["auto", "scroll"].includes(ancestorStyle.overflowX) &&
          ancestor.scrollWidth > ancestor.clientWidth + 1 &&
          ancestorBox.left + window.scrollX >= -1 &&
          ancestorBox.right + window.scrollX <= window.innerWidth + 1
        ) {
          scrollableGrid = true;
        }
        if (ancestor === root) break;
      }
      if (clippedWithoutScroll) {
        problems.push(`calendar button ${index + 1} is clipped without scroll`);
        continue;
      }
      if (!outsideViewport && !outsideCalendarShell && !scrollableGrid)
        continue;
      if (!button.matches(choice)) {
        problems.push(
          `calendar navigation button ${index + 1} is outside its view`,
        );
        continue;
      }
      if (scrollableGrid) overflowedChoices.push(index);
      else
        problems.push(
          `calendar choice ${index + 1} has no reachable grid scroll`,
        );
    }
    return {
      problems,
      overflowedChoices,
      scrollX: window.scrollX,
      scrollY: window.scrollY,
    };
  }, choiceSelector);
  expect(
    audit.problems,
    "Calendar controls must be horizontally reachable",
  ).toEqual([]);
  try {
    for (const index of audit.overflowedChoices) {
      const button = calendar.locator("button").nth(index);
      await button.scrollIntoViewIfNeeded();
      const reachable = await button.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        const hit = document.elementFromPoint(x, y);
        let insideScrollports = true;
        for (
          let ancestor = element.parentElement;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          const style = window.getComputedStyle(ancestor);
          if (["auto", "scroll", "hidden", "clip"].includes(style.overflowX)) {
            const scrollport = ancestor.getBoundingClientRect();
            if (
              box.left < scrollport.left - 1 ||
              box.right > scrollport.right + 1
            )
              insideScrollports = false;
          }
          if (ancestor.matches(".usa-date-picker__calendar")) break;
        }
        return (
          box.left >= -1 &&
          box.right <= window.innerWidth + 1 &&
          y >= 0 &&
          y < window.innerHeight &&
          insideScrollports &&
          (hit === element || element.contains(hit))
        );
      });
      expect(
        reachable,
        `Grid choice ${index + 1} must scroll into view and be hit-testable`,
      ).toBe(true);
    }
  } finally {
    if (audit.overflowedChoices.length)
      await page.evaluate(({ x, y }) => window.scrollTo(x, y), {
        x: audit.scrollX,
        y: audit.scrollY,
      });
  }
}

/**
 * The open `view` (date, month or year) renders its choices, keeps every
 * control reachable and shows its choice and selection text unclipped.
 */
export async function expectCalendarViewFits(page, view) {
  const choices = {
    date: ".usa-date-picker__calendar__date",
    month: ".usa-date-picker__calendar__month",
    year: ".usa-date-picker__calendar__year",
  };
  if (!Object.hasOwn(choices, view))
    throw new Error(`Unknown calendar view: ${view}`);
  const calendar = page.locator(".usa-date-picker__calendar:not([hidden])");
  expect(await calendar.count(), "Calendar view must be open").toBe(1);
  const choiceCount = await calendar.locator(choices[view]).count();
  expect(choiceCount, `Rendered ${view} choice count`).toBeGreaterThanOrEqual(
    view === "date" ? 28 : 12,
  );
  await expectCalendarHorizontalReachability(page, calendar, choices[view]);
  await expectTextUnclipped(
    page,
    `.usa-date-picker__calendar:not([hidden]) ${choices[view]}`,
    choiceCount,
  );
  if (view === "date")
    await expectTextUnclipped(
      page,
      ".usa-date-picker__calendar:not([hidden]) .usa-date-picker__calendar__month-selection, .usa-date-picker__calendar:not([hidden]) .usa-date-picker__calendar__year-selection",
      2,
    );
}
