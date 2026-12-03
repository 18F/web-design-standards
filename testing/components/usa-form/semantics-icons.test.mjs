import { describe } from "vitest";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-form/browser.mjs";
import { report } from "#components/usa-file-input/files.mjs";

const calendar = "#form-example .usa-date-picker__calendar";

/**
 * Each icon shown inside `root`, in document order: an `img` or `svg`
 * element, or a CSS background or mask image on an element or its `::before`
 * or `::after`, named by its image file or sprite symbol. A select's arrow
 * belongs to the select, and the combo box and time picker keep theirs
 * visually hidden, so selects are left out. Each icon comes with the index of
 * the button it sits in and of its own `img` or `svg` element (-1 for none),
 * its generated content and whether it is hidden: by an aria-hidden ancestor,
 * as an `img` with empty alt text or a presentation role, or as a CSS image
 * on anything but an `img` or `svg` whose generated content adds no text.
 */
const iconsIn = (page, root) =>
  page.locator(root).evaluate((container) => {
    const buttons = [...container.querySelectorAll("button")];
    const images = [...container.querySelectorAll("img, svg")];
    const fileOf = (value) =>
      value?.match(/url\("?[^")]*?([^/")]+)\.svg"?\)/)?.[1];
    const icons = [];
    for (const element of container.querySelectorAll("*")) {
      if (element.closest("select, svg *") || !element.checkVisibility())
        continue;
      const button = buttons.indexOf(element.closest("button"));
      const drawn = [];
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        if (pseudo && style.content === "none") continue;
        const icon =
          fileOf(style.backgroundImage) ??
          fileOf(style.maskImage || style.webkitMaskImage);
        if (icon) drawn.push({ icon, text: pseudo ? style.content : '""' });
      }
      if (images.includes(element) && !drawn.length)
        drawn.push({
          icon:
            element.querySelector("use")?.getAttribute("href").split("#")[1] ??
            element.getAttribute("src")?.split("/").pop(),
          text: '""',
        });
      const hidden =
        Boolean(element.closest('[aria-hidden="true"]')) ||
        element.matches('img[alt=""], [role="presentation"], [role="none"]');
      for (const { icon, text } of drawn)
        icons.push({
          icon,
          button,
          hidden: hidden || (!images.includes(element) && text === '""'),
          text,
          image: images.indexOf(element),
        });
    }
    return icons;
  });

/**
 * How each icon inside `root` reaches the accessibility tree: hidden, named
 * by the button it sits in, as generated text, or as an exposed image.
 */
async function iconExposures(page, root) {
  const exposures = [];
  for (const { icon, button, hidden, text, image } of await iconsIn(
    page,
    root,
  )) {
    let exposure = "hidden";
    if (button >= 0) {
      const node = await accessibleNode(
        page.locator(root).locator("button").nth(button),
      );
      exposure = `named by ${node.role} "${node.name}"`;
    } else if (!hidden && image >= 0) {
      const node = await accessibleNode(
        page.locator(root).locator("img, svg").nth(image),
      );
      exposure = `exposed as ${node.role} "${node.name}"`;
    } else if (!hidden) exposure = `exposed as text ${text}`;
    exposures.push([icon, exposure]);
  }
  return exposures;
}

/**
 * The icons inside `root` are exactly `expected`, pairs of an icon and how
 * it is exposed, and the accessibility tree there holds no image.
 */
async function expectIconsExposed(page, expected, root = "#form-example") {
  const exposures = await iconExposures(page, root);
  expect(
    exposures.map(([icon]) => icon),
    "Icons the example shows",
  ).toEqual(expected.map(([icon]) => icon));
  for (const [index, [icon, exposure]] of expected.entries())
    expect(exposures[index][1], `The ${icon} icon must be ${exposure}`).toBe(
      exposure,
    );
  const tree = await page.locator(root).ariaSnapshot();
  expect(
    tree.split("\n").filter((line) => /^\s*- img\b/.test(line)),
    `Images in the accessibility tree\n${tree}`,
  ).toEqual([]);
}

/** Chooses a fruit, an appointment time and a PDF in the collection. */
async function chooseValues(page) {
  await page.locator("#fruit").fill("Apple");
  await page.locator("#fruit--list li").first().click();
  await page.locator("#appointment-time").fill("9:00a");
  await page.locator("#appointment-time--list li").first().click();
  await page.locator("#file-input-single").setInputFiles(report);
  await expect
    .poll(() =>
      page
        .locator("#form-example .usa-file-input__preview-image")
        .evaluateAll((previews) =>
          previews.map((preview) => preview.className),
        ),
    )
    .toEqual([
      "usa-file-input__preview-image usa-file-input__preview-image--pdf",
    ]);
}

const toggle = ["expand_more", 'named by button "Toggle the dropdown list"'];
const clear = ["close", 'named by button "Clear the select contents"'];
const calendarButton = ["calendar_today", 'named by button "Toggle calendar"'];
const prefix = ["credit_card", "hidden"];

// The combo box, date picker, input prefix and time picker icons, in order.
const controlIcons = [toggle, calendarButton, prefix, toggle];
const errorIcons = [["warning", "hidden"], ...controlIcons];

// With a value chosen, each combo box shows its clear button before its
// toggle, and the file input shows the PDF's preview before the prefix.
const filledIcons = [
  ["warning", "hidden"],
  clear,
  toggle,
  calendarButton,
  ["file-pdf", "hidden"],
  prefix,
  clear,
  toggle,
];

describe("error variant", () => {
  test("[FM-S16] Each icon is hidden as decoration or named by its button", async ({
    page,
    openForm,
  }) => {
    await openForm("error");
    await expectIconsExposed(page, errorIcons);
  });

  test("[FM-S16-filled] Each icon is hidden or named once a fruit, time and file are chosen", async ({
    page,
    openForm,
  }) => {
    await openForm("error");
    await chooseValues(page);
    await expectIconsExposed(page, filledIcons);
  });

  test("[FM-S16-calendar] Each calendar navigation icon is named by its button", async ({
    page,
    openForm,
  }) => {
    await openForm("error");
    await page.locator("#form-example .usa-date-picker__button").click();
    await expectIconsExposed(
      page,
      [
        ["navigate_far_before", 'named by button "Navigate back one year"'],
        ["navigate_before", 'named by button "Navigate back one month"'],
        ["navigate_next", 'named by button "Navigate forward one month"'],
        ["navigate_far_next", 'named by button "Navigate forward one year"'],
      ],
      calendar,
    );
    await page
      .locator(`${calendar} .usa-date-picker__calendar__month-selection`)
      .click();
    await expectIconsExposed(page, [], calendar);
    await page
      .locator(`${calendar} .usa-date-picker__calendar__month`)
      .first()
      .click();
    await page
      .locator(`${calendar} .usa-date-picker__calendar__year-selection`)
      .click();
    await expectIconsExposed(
      page,
      [
        ["navigate_before", 'named by button "Navigate back 12 years"'],
        ["navigate_next", 'named by button "Navigate forward 12 years"'],
      ],
      calendar,
    );
  });
});

describe("disabled variant", () => {
  test("[FM-S16] Each icon is hidden as decoration or named by its button", async ({
    page,
    openForm,
  }) => {
    await openForm("disabled");
    await expectIconsExposed(page, controlIcons);
  });
});

describe("reset password variant", () => {
  test("[FM-S16] The alert icon is hidden as decoration", async ({
    page,
    openForm,
  }) => {
    await openForm("reset-password");
    await expectIconsExposed(page, [["info", "hidden"]]);
  });
});

describe("negative controls", () => {
  /**
   * Scenario: the error collection's input prefix and its icon lose
   * aria-hidden, so the icon's `role="img"` exposes an unnamed image.
   * Expected: the icon check rejects the credit card icon.
   */
  test(
    "[FM-S16] A collection with an exposed prefix icon fails the icon check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await page
        .locator("#form-example :is(.usa-input-prefix, .usa-input-prefix svg)")
        .evaluateAll((parts) =>
          parts.forEach((part) => part.removeAttribute("aria-hidden")),
        );
      await expect(expectIconsExposed(page, errorIcons)).rejects.toThrow(
        "The credit_card icon must be hidden",
      );
    },
  );

  /**
   * Scenario: the error collection's combo box toggle loses its aria-label,
   * so the icon-only button has no name.
   * Expected: the icon check rejects the unnamed toggle.
   */
  test(
    "[FM-S16] A collection with an unnamed dropdown toggle fails the icon check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await page
        .locator("#form-example .usa-combo-box__toggle-list")
        .first()
        .evaluate((button) => button.removeAttribute("aria-label"));
      await expect(expectIconsExposed(page, errorIcons)).rejects.toThrow(
        'The expand_more icon must be named by button "Toggle the dropdown list"',
      );
    },
  );

  /**
   * Scenario: the error collection's alert icon is given the text "Warning"
   * as generated content.
   * Expected: the icon check rejects the alert icon, which no longer adds no
   * text.
   */
  test(
    "[FM-S16] A collection whose alert icon adds text fails the icon check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await page.addStyleTag({
        content:
          '#form-example .usa-alert__body::before { content: "Warning" !important; }',
      });
      await expect(expectIconsExposed(page, errorIcons)).rejects.toThrow(
        "The warning icon must be hidden",
      );
    },
  );

  /**
   * Scenario: after a PDF is chosen, its preview loses aria-hidden and its
   * image loses its empty alt text.
   * Expected: the icon check rejects the exposed PDF icon.
   */
  test(
    "[FM-S16-filled] A collection with an exposed file preview fails the icon check",
    { tags: ["control"] },
    async ({ page, openForm }) => {
      await openForm("error");
      await chooseValues(page);
      await page
        .locator("#form-example .usa-file-input__preview")
        .evaluate((preview) => {
          preview.removeAttribute("aria-hidden");
          preview.querySelector("img").removeAttribute("alt");
        });
      await expect(expectIconsExposed(page, filledIcons)).rejects.toThrow(
        "The file-pdf icon must be hidden",
      );
    },
  );
});
