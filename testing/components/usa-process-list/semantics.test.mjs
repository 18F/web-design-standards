import { describe } from "vitest";
import { test, expect } from "#components/usa-process-list/browser.mjs";

/**
 * Playwright computes these roles from the DOM and ARIA in every browser. It
 * does not apply WebKit's platform rule that can drop the list role when
 * list-style is none; only VoiceOver in the screen reader job observes that.
 */
const threeSteps = ["- list:", ...Array(3).fill("  - listitem:")];

/** A step that opens with a named level 4 heading, then its description. */
const stepWithHeading = [
  "  - listitem:",
  '    - heading "<name>" [level=4]',
  "    - paragraph",
];
/** The first default step also holds a nested list of three items. */
const defaultOutline = [
  "- list:",
  ...stepWithHeading,
  "    - list:",
  ...Array(3).fill("      - listitem"),
  ...stepWithHeading,
  ...stepWithHeading,
];
const customSizingOutline = [
  "- list:",
  ...stepWithHeading,
  ...stepWithHeading,
  ...stepWithHeading,
];
/** Each no-text step holds only its title, as a paragraph. */
const noTextOutline = [
  "- list:",
  ...Array(3).fill(["  - listitem:", "    - paragraph"]).flat(),
];

/**
 * The accessibility outline of the process list, with the text of
 * paragraphs and list items and the names of headings left out, so it shows
 * roles, heading levels and nesting only.
 */
async function outlineOf(page) {
  return (await page.locator(".usa-process-list").ariaSnapshot())
    .replace(/^(\s*- (?:paragraph|listitem)): .+$/gmu, "$1")
    .replace(/^(\s*- heading) "[^"]+"/gmu, '$1 "<name>"')
    .split("\n");
}

/**
 * The example is one ordered list, exposed as a list of exactly three list
 * items: the outline's top two levels.
 */
async function expectListOfThreeSteps(page) {
  expect(
    await page
      .locator("#process-list-example > *")
      .evaluateAll((elements) => elements.map((element) => element.tagName)),
    "Example element",
  ).toEqual(["OL"]);
  expect(
    (await outlineOf(page)).filter((line) => /^ {0,2}-/u.test(line)),
    "Top two outline levels",
  ).toEqual(threeSteps);
}

async function expectStepOutline(page, outline) {
  expect(await outlineOf(page), "Step outline").toEqual(outline);
}

describe("default variant", () => {
  test("[PL-S01] The ordered list exposes a list role with three steps", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await expectListOfThreeSteps(page);
  });

  /**
   * Expected: each step starts with a named level 4 heading, followed by its
   * description; the first step's nested list sits inside it.
   */
  test("[PL-S02] Each step starts with a level 4 heading", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await expectStepOutline(page, defaultOutline);
  });
});

describe("custom-sizing variant", () => {
  test("[PL-S01] The ordered list exposes a list role with three steps", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await expectListOfThreeSteps(page);
  });

  test("[PL-S02] Each step starts with a level 4 heading", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await expectStepOutline(page, customSizingOutline);
  });
});

describe("no-text variant", () => {
  /**
   * Expected: the ordered list is a list of three list items, and each item
   * holds only its title, as a paragraph.
   */
  test("[PL-S01] The ordered list exposes a list role with three steps", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("no-text");
    await expectListOfThreeSteps(page);
    await expectStepOutline(page, noTextOutline);
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one detail broken, as each control describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the default list and its steps get `role="none"`, as markup
   * built from plain blocks would expose them.
   * Expected: the list role check rejects an outline without the list.
   */
  test("[PL-S01] A process list without its list role fails the list role check", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("default");
    await page
      .locator(".usa-process-list, .usa-process-list > li")
      .evaluateAll((elements) =>
        elements.forEach((element) => element.setAttribute("role", "none")),
      );
    await expect(expectListOfThreeSteps(page)).rejects.toThrow(
      "Top two outline levels",
    );
  });

  /**
   * Scenario: the second custom-sizing step's title is an `h3` instead of an
   * `h4`.
   * Expected: the heading check rejects the outline.
   */
  test("[PL-S02] A step heading at another level fails the heading check", async ({
    page,
    openProcessList,
  }) => {
    await openProcessList("custom-sizing");
    await page
      .locator(".usa-process-list__heading")
      .nth(1)
      .evaluate((heading) => {
        const replacement = document.createElement("h3");
        replacement.className = heading.className;
        replacement.append(...heading.childNodes);
        heading.replaceWith(replacement);
      });
    await expect(expectStepOutline(page, customSizingOutline)).rejects.toThrow(
      "Step outline",
    );
  });
});
