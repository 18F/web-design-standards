import { expect } from "vitest";
import { fontsSettled } from "#support/isolation.mjs";
import {
  expectBeforeBoxClearOfText as expectIndicatorsClearOfText,
  expectInsideViewport,
  expectLabelsFit,
  expectTextBlocksApart,
} from "#support/layout.mjs";
import { alerts, alertText, textCount } from "#components/usa-alert/alerts.mjs";

/**
 * The alert's heading, text and list stay inside the viewport with their
 * text and links; all of the alert's text is painted, unclipped and inside
 * the alert's body, and the page needs no horizontal scrolling; no line of
 * one block overlaps a line of another; and on alerts with a type icon the
 * icon overlaps no text.
 */
export async function expectAlertTextFits(page, variant) {
  await expectInsideViewport(page, {
    selector: alertText,
    count: textCount(variant),
  });
  await expectLabelsFit(page, {
    selector: ".usa-alert__body",
    noun: "Alert",
    count: 1,
  });
  await expectTextBlocksApart(page, { selector: alertText });
  if (alerts[variant].icon)
    await expectIndicatorsClearOfText(page, {
      selector: ".usa-alert__body",
      noun: "Alert",
      part: "icon",
    });
}

/**
 * Makes the heading and the text long enough to wrap onto several lines at
 * 320px, and gives the text a short email address. The alert's text sets no
 * `overflow-wrap`, so an address wider than the text column would not wrap.
 */
export async function lengthenText(page) {
  await page.locator(".usa-alert__heading").evaluateAll((headings) => {
    for (const heading of headings)
      heading.append(" with a title long enough to wrap on a narrow screen");
  });
  await page.locator(".usa-alert__text").evaluateAll((texts) => {
    for (const text of texts)
      text.append(
        " Write to help@example.gov with your full name, your date of birth and the reference number we sent you.",
      );
  });
  await fontsSettled(page);
}

/**
 * Items of one list level start their text at the same place, and each
 * deeper level starts at least 8px further right than the level above, so
 * the indents show the nesting the lists expose. `where` names the layout in
 * the failure message.
 */
export async function expectListLevelsIndented(page, where) {
  const items = await page
    .locator(".usa-alert__body > .usa-list li")
    .evaluateAll((elements) =>
      elements.map((item) => {
        const range = document.createRange();
        range.selectNodeContents(item.firstChild);
        let level = 0;
        for (
          let node = item;
          !node.classList.contains("usa-alert__body");
          node = node.parentElement
        )
          if (node.matches("ul, ol")) level += 1;
        return { level, start: range.getBoundingClientRect().left };
      }),
    );
  const byLevel = new Map();
  for (const { level, start } of items)
    byLevel.set(level, [...(byLevel.get(level) ?? []), start]);
  expect([...byLevel.keys()], `List levels ${where}`).toEqual([1, 2, 3]);
  for (const [level, positions] of byLevel) {
    expect(
      Math.max(...positions) - Math.min(...positions),
      `Level ${level} items must start at one position ${where}`,
    ).toBeLessThanOrEqual(1);
    if (level > 1)
      expect(
        positions[0] - byLevel.get(level - 1)[0],
        `Level ${level} must start further right than level ${level - 1} ${where}`,
      ).toBeGreaterThanOrEqual(8);
  }
}
