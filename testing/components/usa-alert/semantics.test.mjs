import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { expectedTree } from "#components/usa-alert/alerts.mjs";

/**
 * Scenario: read the accessibility tree of the example.
 * Expected: the tree the story's data implies: a heading, when the story has
 * a title, at level 4 before the text, the link inside the text, the Test
 * page's lists nested in their parent items, and the alert role around them
 * only when the story sets it.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/alert/
 */
async function expectAlertTree(page, variant) {
  expect(
    await page.locator("#alert-example").ariaSnapshot(),
    "The alert tree",
  ).toBe(expectedTree(variant));
}

/**
 * Scenario: read the computed style of the alert's type icon, the
 * .usa-alert__body::before pseudo-element.
 * Expected: the icon is displayed and drawn by a mask image, and its
 * generated content is empty, so it adds no text to the alert's name or to
 * what a screen reader reads. The heading and text carry the alert's
 * meaning.
 * Source: https://www.w3.org/WAI/tutorials/images/decorative/
 */
async function expectIconDecorative(page) {
  const icon = await page.locator(".usa-alert__body").evaluate((body) => {
    const style = getComputedStyle(body, "::before");
    return {
      display: style.display,
      content: style.content,
      mask: style.maskImage || style.webkitMaskImage,
    };
  });
  expect(icon.display, "The alert icon must be displayed").not.toBe("none");
  expect(icon.mask, "The alert icon must be drawn by a mask image").toMatch(
    /^url\(/,
  );
  expect(icon.content, "The alert icon's generated text").toBe('""');
}

describe("default variant", () => {
  test("[AL-S01] The alert exposes its text and link without a role of its own", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectAlertTree(page, "default");
  });
});

describe("emergency variant", () => {
  test("[AL-S01] The alert role holds the level 4 heading, then the text and its link", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectAlertTree(page, "emergency");
  });

  test("[AL-S02] The type icon is generated content without text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectIconDecorative(page);
  });
});

describe("error variant", () => {
  test("[AL-S01] The alert role holds the level 4 heading, then the text and its link", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectAlertTree(page, "error");
  });

  test("[AL-S02] The type icon is generated content without text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectIconDecorative(page);
  });
});

describe("info variant", () => {
  test("[AL-S01] The level 4 heading comes before the text and its link", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectAlertTree(page, "info");
  });

  test("[AL-S02] The type icon is generated content without text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectIconDecorative(page);
  });
});

describe("no-header variant", () => {
  test("[AL-S01] The alert exposes its text and link without a role of its own", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectAlertTree(page, "no-header");
  });

  test("[AL-S02] The type icon is generated content without text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectIconDecorative(page);
  });
});

describe("no-icon variant", () => {
  test("[AL-S01] The alert exposes its text and link without a role of its own", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectAlertTree(page, "no-icon");
  });
});

describe("slim variant", () => {
  test("[AL-S01] The alert exposes its text and link without a role of its own", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectAlertTree(page, "slim");
  });

  test("[AL-S02] The type icon is generated content without text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectIconDecorative(page);
  });
});

describe("success variant", () => {
  test("[AL-S01] The level 4 heading comes before the text and its link", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectAlertTree(page, "success");
  });

  test("[AL-S02] The type icon is generated content without text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectIconDecorative(page);
  });
});

describe("warning variant", () => {
  test("[AL-S01] The level 4 heading comes before the text and its link", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectAlertTree(page, "warning");
  });

  test("[AL-S02] The type icon is generated content without text", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectIconDecorative(page);
  });
});

describe("test variant", () => {
  test("[AL-S01] The text, its link and the three nested list levels keep their structure", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectAlertTree(page, "test");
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
   * Scenario: on the Test page, give the child list role="none", flattening
   * it out of the tree, then run the tree check.
   * Expected: the check rejects the tree, which no longer shows the second
   * level as a list.
   */
  test("[AL-S01] A child list without its list role fails the tree check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await page
      .locator(".usa-alert__body > .usa-list > li > ul")
      .evaluate((list) => list.setAttribute("role", "none"));
    await expect(expectAlertTree(page, "test")).rejects.toThrow(
      "The alert tree",
    );
  });

  /**
   * Scenario: give the warning alert's icon the generated text "Warning",
   * then run the icon check.
   * Expected: the check rejects the icon, which now adds text.
   */
  test("[AL-S02] An icon with generated text fails the icon check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await page.addStyleTag({
      content: '.usa-alert__body::before { content: "Warning" !important; }',
    });
    await expect(expectIconDecorative(page)).rejects.toThrow(
      "The alert icon's generated text",
    );
  });
});
