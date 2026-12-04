import { describe } from "vitest";
import { test, expect } from "#components/usa-accordion/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import {
  buttonAt,
  buttons,
  example,
  expectOpenPanels,
  panelIds,
  titles,
} from "#components/usa-accordion/assertions.mjs";

/**
 * Scenario: inspect each button's role, accessible name and visible text.
 * Expected: one button per title, named exactly by the title it shows.
 */
async function expectEachButtonNamedByItsTitle(page) {
  expect(await buttons(page).count(), "Button count").toBe(5);
  for (const [index, title] of titles.entries()) {
    const button = buttonAt(page, index);
    expect(
      await button.isVisible(),
      `Button ${index + 1} must be visible`,
    ).toBe(true);
    expect(
      normalizeSpace(await button.innerText()),
      `Button ${index + 1} text`,
    ).toBe(title);
    const named = example(page).getByRole("button", {
      name: title,
      exact: true,
    });
    expect(await named.count(), `Buttons named "${title}"`).toBe(1);
    expect(
      await named.evaluate(
        (element, target) => element === target,
        await button.elementHandle(),
      ),
      `The button named "${title}" must be button ${index + 1}`,
    ).toBe(true);
  }
}

/**
 * Scenario: on load, compare each button's exposed expanded state with its
 * panel's visibility.
 * Expected: the first button is expanded with its panel shown; the others
 * are collapsed with their panels hidden.
 */
async function expectInitialExpandedStates(page) {
  await expectOpenPanels(page, [0]);
  for (const [index, title] of titles.entries())
    expect(
      await example(page)
        .getByRole("button", {
          name: title,
          exact: true,
          expanded: index === 0,
        })
        .count(),
      `Buttons named "${title}" with the expected expanded state`,
    ).toBe(1);
}

/**
 * Scenario: inspect the heading around each button.
 * Expected: each button is the only content of a heading named by its title,
 * and every heading has the same level, so the panels are siblings in the
 * document outline.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
 */
async function expectEachButtonInItsOwnHeading(page) {
  const headings = await buttons(page).evaluateAll((elements) =>
    elements.map((button) => {
      const heading = button.parentElement;
      return {
        tag: heading.tagName,
        onlyChild:
          heading.children.length === 1 &&
          heading.textContent.trim() === button.textContent.trim(),
      };
    }),
  );
  expect(headings, "Headings").toHaveLength(5);
  for (const [index, heading] of headings.entries()) {
    expect(heading.tag, `Heading ${index + 1} element`).toMatch(/^H[1-6]$/);
    expect(
      heading.onlyChild,
      `Button ${index + 1} must be the only content of its heading`,
    ).toBe(true);
  }
  expect(
    new Set(headings.map(({ tag }) => tag)).size,
    "Heading level count",
  ).toBe(1);
  const level = Number(headings[0].tag.slice(1));
  for (const title of titles) {
    const heading = example(page).getByRole("heading", {
      name: title,
      exact: true,
      level,
    });
    expect(await heading.count(), `Headings named "${title}"`).toBe(1);
    expect(
      await heading.getByRole("button", { name: title, exact: true }).count(),
      `Buttons named "${title}" in its heading`,
    ).toBe(1);
  }
}

/**
 * Scenario: follow each button's aria-controls in the live document.
 * Expected: it names exactly one element, the panel directly after the
 * button's heading, and no two buttons share a panel.
 */
async function expectEachButtonControlsItsPanel(page, prefix) {
  const references = await buttons(page).evaluateAll((elements) =>
    elements.map((button) => {
      const id = button.getAttribute("aria-controls");
      const matches = document.querySelectorAll(`[id="${id}"]`);
      return {
        id,
        matches: matches.length,
        follows: button.parentElement.nextElementSibling === matches[0],
      };
    }),
  );
  expect(references, "Panel references").toEqual(
    panelIds(prefix).map((id) => ({ id, matches: 1, follows: true })),
  );
}

/**
 * Scenario: inspect how each button draws its plus or minus icon.
 * Expected: the icon is a CSS background image or an empty generated box, so
 * it adds no text, image or name; the name stays the title.
 */
async function expectIconsAreDecorativeCss(page) {
  const icons = await buttons(page).evaluateAll((elements) =>
    elements.map((button) => {
      const generated = (pseudo) => getComputedStyle(button, pseudo).content;
      return {
        image: getComputedStyle(button).backgroundImage,
        children: button.children.length,
        before: generated("::before"),
        after: generated("::after"),
      };
    }),
  );
  expect(icons, "Icons").toHaveLength(5);
  for (const [index, icon] of icons.entries()) {
    expect(icon.image, `Button ${index + 1} background image`).toMatch(
      /usa-icons\/(add|remove)\.svg/,
    );
    expect(icon.children, `Button ${index + 1} child elements`).toBe(0);
    expect(
      ["none", "normal", '""'],
      `Button ${index + 1} ::before content`,
    ).toContain(icon.before);
    expect(
      ["none", "normal", '""'],
      `Button ${index + 1} ::after content`,
    ).toContain(icon.after);
  }
  await expectEachButtonNamedByItsTitle(page);
}

/**
 * Scenario: click each button in turn.
 * Expected: after every click the exposed expanded state of all five buttons
 * matches their panels. `openAfter[index]` lists the panels open after the
 * click on button `index`.
 */
async function expectStateFollowsEachClick(page, openAfter) {
  for (const [index, open] of openAfter.entries()) {
    await buttonAt(page, index).click();
    await expectOpenPanels(page, open);
    for (const [other, title] of titles.entries())
      expect(
        await example(page)
          .getByRole("button", {
            name: title,
            exact: true,
            expanded: open.includes(other),
          })
          .count(),
        `Buttons named "${title}" with the expected expanded state after clicking ${titles[index]}`,
      ).toBe(1);
  }
}

/**
 * Single-select: each click opens its panel and closes the rest, except the
 * first click, which closes the initially open first panel.
 */
const singleSelectClicks = [[], [1], [2], [3], [4]];
/** Multiselectable: the first click closes the first panel; the others add. */
const multiselectClicks = [[], [1], [1, 2], [1, 2, 3], [1, 2, 3, 4]];

describe("default variant", () => {
  test("[AC-S01] Each button is named by its visible title", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectEachButtonNamedByItsTitle(page);
  });

  test("[AC-S02] Each expanded state matches its panel on load", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectInitialExpandedStates(page);
  });

  test("[AC-S03] Each button is the only content of a heading at one level", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectEachButtonInItsOwnHeading(page);
  });

  test("[AC-S04] Each button controls the panel after its heading", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectEachButtonControlsItsPanel(page, "");
  });

  test("[AC-S05] Icons are decorative CSS that add nothing to the name", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectIconsAreDecorativeCss(page);
  });

  test("[AC-S06] Expanded states follow each click", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("default");
    await expectStateFollowsEachClick(page, singleSelectClicks);
  });

  /**
   * Scenario: each button gets generated `::after` content reading "plus".
   * Expected: the name check rejects an icon that adds text.
   */
  test(
    "[AC-S05] An icon that adds text fails the name check",
    { tags: ["control"] },
    async ({ page, openAccordion }) => {
      await openAccordion("default");
      await page.addStyleTag({
        content: ".usa-accordion__button::after { content: 'plus'; }",
      });
      await expect(expectIconsAreDecorativeCss(page)).rejects.toThrow();
    },
  );
});

describe("bordered variant", () => {
  test("[AC-S01] Each button is named by its visible title", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectEachButtonNamedByItsTitle(page);
  });

  test("[AC-S02] Each expanded state matches its panel on load", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectInitialExpandedStates(page);
  });

  test("[AC-S03] Each button is the only content of a heading at one level", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectEachButtonInItsOwnHeading(page);
  });

  test("[AC-S04] Each button controls the panel after its heading", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectEachButtonControlsItsPanel(page, "b-");
  });

  test("[AC-S05] Icons are decorative CSS that add nothing to the name", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectIconsAreDecorativeCss(page);
  });

  test("[AC-S06] Expanded states follow each click", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("bordered");
    await expectStateFollowsEachClick(page, singleSelectClicks);
  });
});

describe("multiselectable variant", () => {
  test("[AC-S01] Each button is named by its visible title", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectEachButtonNamedByItsTitle(page);
  });

  test("[AC-S02] Each expanded state matches its panel on load", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectInitialExpandedStates(page);
  });

  test("[AC-S03] Each button is the only content of a heading at one level", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectEachButtonInItsOwnHeading(page);
  });

  test("[AC-S04] Each button controls the panel after its heading", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectEachButtonControlsItsPanel(page, "m-");
  });

  test("[AC-S05] Icons are decorative CSS that add nothing to the name", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectIconsAreDecorativeCss(page);
  });

  test("[AC-S06] Expanded states follow each click", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("multiselectable");
    await expectStateFollowsEachClick(page, multiselectClicks);
  });
});

describe("icon-start variant", () => {
  test("[AC-S01] Each button is named by its visible title", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-start");
    await expectEachButtonNamedByItsTitle(page);
  });

  test("[AC-S03] Each button is the only content of a heading at one level", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-start");
    await expectEachButtonInItsOwnHeading(page);
  });

  test("[AC-S04] Each button controls the panel after its heading", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-start");
    await expectEachButtonControlsItsPanel(page, "s-");
  });

  test("[AC-S05] Icons are decorative CSS that add nothing to the name", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-start");
    await expectIconsAreDecorativeCss(page);
  });
});

describe("icon-end variant", () => {
  test("[AC-S01] Each button is named by its visible title", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectEachButtonNamedByItsTitle(page);
  });

  test("[AC-S03] Each button is the only content of a heading at one level", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectEachButtonInItsOwnHeading(page);
  });

  test("[AC-S04] Each button controls the panel after its heading", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectEachButtonControlsItsPanel(page, "");
  });

  test("[AC-S05] Icons are decorative CSS that add nothing to the name", async ({
    page,
    openAccordion,
  }) => {
    await openAccordion("icon-end");
    await expectIconsAreDecorativeCss(page);
  });
});
