import { describe } from "vitest";
import { test, expect } from "#components/usa-icon-list/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";

/**
 * The reviewed titles of each rich story, each with words its paragraph must
 * contain to be about that title's topic.
 */
const reviewedTitles = {
  "custom-rich": [
    { title: "Let the sun shine.", topic: "allow the sun" },
    { title: "Adjust your schedule.", topic: "early in the morning" },
    { title: "Fill it up.", topic: "Wash full loads" },
  ],
  rich: [
    { title: "Donate cash when possible.", topic: "Financial contributions" },
    {
      title: "Confirm what donations are needed.",
      topic: "Unneeded and unsolicited goods",
    },
    {
      title: "Talk to trusted organizations about volunteering.",
      topic: "volunteer",
    },
  ],
};

/**
 * The default story's reviewed items: two things to do, marked with a check
 * circle, and one to avoid, marked with a cancel circle.
 */
const doAndDont = [
  { text: "Wash your hands for 20 seconds with soap", icon: "check_circle" },
  { text: "Stay six feet away from others", icon: "check_circle" },
  { text: "Avoid large gatherings", icon: "cancel" },
];

/**
 * This is the copy contract for these examples, not a judgment of arbitrary
 * consumer wording. Each item shows its reviewed title, its paragraph holds
 * words on that title's topic and no two items share a paragraph.
 */
async function expectTitlesDescribeParagraphs(page, variant) {
  const items = await page
    .locator(".usa-icon-list__content")
    .evaluateAll((contents) =>
      contents.map((content) => ({
        title: content.querySelector(".usa-icon-list__title")?.textContent,
        paragraph: content.querySelector("p")?.textContent,
      })),
    );
  const reviewed = reviewedTitles[variant];
  expect(
    items.map(({ title }) => normalizeSpace(title ?? "")),
    "Item titles",
  ).toEqual(reviewed.map(({ title }) => title));
  for (const [index, { title, topic }] of reviewed.entries()) {
    const paragraph = normalizeSpace(items[index].paragraph ?? "");
    expect(
      paragraph.toLowerCase().includes(topic.toLowerCase()),
      `The paragraph under "${title}" must mention "${topic}": ${paragraph}`,
    ).toBe(true);
    for (let other = 0; other < index; other += 1)
      expect(
        paragraph,
        `The paragraph under "${title}" must differ from the paragraph under "${reviewed[other].title}"`,
      ).not.toBe(normalizeSpace(items[other].paragraph ?? ""));
  }
}

/**
 * The reviewed default items, in order, each with its icon: the words alone
 * say which items to do and that the last is to avoid.
 */
async function expectWordsCarryDoAndDont(page) {
  const items = await page
    .locator(".usa-icon-list__item")
    .evaluateAll((elements) =>
      elements.map((item) => ({
        text: item.querySelector(".usa-icon-list__content").textContent,
        icon: item
          .querySelector(".usa-icon use")
          .getAttribute("href")
          .split("#")
          .at(-1),
      })),
    );
  expect(
    items.map(({ text, icon }) => ({ text: normalizeSpace(text), icon })),
    "Items and their icons",
  ).toEqual(doAndDont);
}

describe("default variant", () => {
  test(
    "[IL-C02] The words of each item say what to do or avoid without its icon",
    { tags: ["reviewed-copy"] },
    async ({ page, openIconList }) => {
      await openIconList("default");
      await expectWordsCarryDoAndDont(page);
    },
  );
});

describe("custom-rich variant", () => {
  test(
    "[IL-C01] Each title describes the paragraph below it",
    { tags: ["reviewed-copy"] },
    async ({ page, openIconList }) => {
      await openIconList("custom-rich");
      await expectTitlesDescribeParagraphs(page, "custom-rich");
    },
  );
});

describe("rich variant", () => {
  /**
   * Scenario: read each title of the rich story and the paragraph below it.
   * Expected: each paragraph is about its title's topic, so the third
   * paragraph speaks of volunteering instead of repeating the first one.
   */
  test(
    "[IL-C01] Each title describes the paragraph below it",
    { tags: ["reviewed-copy", "IL-RICH-TITLE-MISMATCH"] },
    async ({ page, openIconList }) => {
      await openIconList("rich");
      await expectTitlesDescribeParagraphs(page, "rich");
    },
  );
});
