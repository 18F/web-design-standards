import { describe } from "vitest";
import { test, expect } from "#components/usa-alert/browser.mjs";
import { expectLabelsInNames, pressAndRelease } from "#support/pointer.mjs";
import { expectInlineTargets } from "#support/target-size.mjs";
import { viewports } from "#components/usa-alert/assertions.mjs";
import {
  alertLinks,
  alerts,
  clicks,
  exampleLinks,
  storyLink,
} from "#components/usa-alert/alerts.mjs";

/**
 * Scenario: at 1280px and at 320px, measure every link of the example for
 * the inline exception: its display, the other words of its paragraph, the
 * height of each line it spans and what the pointer hits at each line's
 * center.
 * Expected: each link sits inline among other words, no line of it is
 * taller than the text around it, and the pointer reaches it on every
 * line. Returns the number of lines each link spans at 320px.
 */
async function expectLinksInline(page, variant) {
  let measurements = [];
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    measurements = await expectInlineTargets(page.locator(exampleLinks), {
      minimumCount: alerts[variant].links.length,
    });
  }
  return measurements.map(({ lines }) => lines.length);
}

/**
 * Scenario: press the mouse on the alert's link, move to the page corner and
 * release; then press and release on the link.
 * Expected: nothing is activated on the press or the cancelled release; a
 * release on the link activates it once.
 */
async function expectPressCancels(page) {
  const link = page.locator(alertLinks);
  const pending = async () =>
    expect(
      await clicks(page),
      `Pressing "${storyLink}" must not activate it`,
    ).toEqual([]);
  await pressAndRelease(page, link, true, pending);
  expect(
    await clicks(page),
    `Releasing off "${storyLink}" must not activate it`,
  ).toEqual([]);
  await pressAndRelease(page, link, false, pending);
  expect(
    await clicks(page),
    `Releasing on "${storyLink}" must activate it once`,
  ).toEqual([storyLink]);
}

/**
 * Scenario: compare each link's accessible name with its visible text.
 * Expected: every name contains the text shown, so speech input can say
 * what it sees.
 */
async function expectNamesContainLabels(page) {
  await expectLabelsInNames(page, {
    fields: [],
    buttons: page.locator(exampleLinks),
  });
}

describe("default variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("default");
    await expectLinksInline(page, "default");
  });
});

describe("emergency variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("emergency");
    await expectLinksInline(page, "emergency");
  });
});

describe("error variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectLinksInline(page, "error");
  });

  test("[AL-P02] The alert's link activates only when the mouse is released on it", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectPressCancels(page);
  });

  test("[AL-P03] Accessible names contain the visible labels", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await expectNamesContainLabels(page);
  });
});

describe("info variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("info");
    await expectLinksInline(page, "info");
  });
});

describe("no-header variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-header");
    await expectLinksInline(page, "no-header");
  });
});

describe("no-icon variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("no-icon");
    await expectLinksInline(page, "no-icon");
  });
});

describe("slim variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("slim");
    await expectLinksInline(page, "slim");
  });
});

describe("success variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("success");
    await expectLinksInline(page, "success");
  });
});

describe("warning variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("warning");
    await expectLinksInline(page, "warning");
  });
});

describe("test variant", () => {
  test("[AL-P01] Links sit inline in their text and take the pointer on every line at 1280px and 320px", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectLinksInline(page, "test");
  });

  test("[AL-P02] The alert's link activates only when the mouse is released on it", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectPressCancels(page);
  });

  test("[AL-P03] Accessible names contain the visible labels", async ({
    page,
    openAlert,
  }) => {
    await openAlert("test");
    await expectNamesContainLabels(page);
  });
});

/**
 * Positive controls repair one detail and prove the named check accepts it.
 * Scenario: a story with one detail changed, as each control describes.
 * Expected: the named check passes.
 */
describe("positive controls", { tags: ["control"] }, () => {
  /**
   * Scenario: narrow the error alert's text to 7em so its link wraps over
   * two lines at every width, then run the inline target check.
   * Expected: the check accepts the link on both lines.
   */
  test("[AL-P01] A link wrapped over two lines passes the inline target check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content: ".usa-alert__text { width: 7em !important; }",
    });
    expect(await expectLinksInline(page, "error"), "Lines per link").toEqual([
      2,
    ]);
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
   * Scenario: lay the error alert's link out as a block, then run the
   * inline target check.
   * Expected: the check rejects the link, which no longer sits inline in its
   * sentence.
   */
  test("[AL-P01] A link laid out as a block fails the inline target check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content: ".usa-alert a { display: block !important; }",
    });
    await expect(expectLinksInline(page, "error")).rejects.toThrow(
      /a\.usa-link "consectetur adipiscing" at 1280px is laid out block/,
    );
  });

  /**
   * Scenario: move the error alert's link into a paragraph of its own, then
   * run the inline target check.
   * Expected: the check rejects the link, which has no sentence around it.
   */
  test("[AL-P01] A link alone in its paragraph fails the inline target check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.locator(alertLinks).evaluate((link) => {
      const paragraph = document.createElement("p");
      link.parentElement.after(paragraph);
      paragraph.append(link);
    });
    await expect(expectLinksInline(page, "error")).rejects.toThrow(
      /"consectetur adipiscing" at 1280px has no other words in its p$/m,
    );
  });

  /**
   * Scenario: pad the error alert's link 8px above and below, then run the
   * inline target check.
   * Expected: the check rejects the link, which is taller than the text
   * around it, so the line height no longer sets its size.
   */
  test("[AL-P01] A link padded taller than its text fails the inline target check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content: ".usa-alert a { padding: 8px 0 !important; }",
    });
    await expect(expectLinksInline(page, "error")).rejects.toThrow(
      /at 1280px line 1 is [\d.]+px tall, taller than the [\d.]+px text around it/,
    );
  });

  /**
   * Scenario: lay a transparent layer over the error alert's body, then run
   * the inline target check.
   * Expected: the check rejects the link, which the pointer cannot reach.
   */
  test("[AL-P01] A link under a transparent layer fails the inline target check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.addStyleTag({
      content:
        '.usa-alert__body { position: relative !important; } .usa-alert__body::after { content: "" !important; position: absolute !important; inset: 0 !important; }',
    });
    await expect(expectLinksInline(page, "error")).rejects.toThrow(
      /at 1280px is covered at the center of line 1 by div\.usa-alert__body/,
    );
  });

  /**
   * Scenario: make the alert's link activate on mousedown, then run the
   * cancellation check.
   * Expected: the check rejects the press that activates the link.
   */
  test("[AL-P02] A link that activates on press fails the cancellation check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page.evaluate(() =>
      document.addEventListener("mousedown", (event) => {
        const link = event.target.closest(".usa-alert a");
        if (link) link.click();
      }),
    );
    await expect(expectPressCancels(page)).rejects.toThrow(
      `Pressing "${storyLink}" must not activate it`,
    );
  });

  /**
   * Scenario: name the error alert's link "More details" with aria-label,
   * then run the name check.
   * Expected: the check rejects the name, which lacks the visible label.
   */
  test("[AL-P03] A link named apart from its label fails the name check", async ({
    page,
    openAlert,
  }) => {
    await openAlert("error");
    await page
      .locator(alertLinks)
      .evaluate((link) => link.setAttribute("aria-label", "More details"));
    await expect(expectNamesContainLabels(page)).rejects.toThrow(
      `"More details" lacks "${storyLink}"`,
    );
  });
});
