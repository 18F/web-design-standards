import { describe } from "vitest";
import { PNG } from "pngjs";
import { test, expect } from "#components/usa-link/browser.mjs";
import { expectPaintContrast, textContrastMinimum } from "#support/color.mjs";
import { capture, colorsMatch, pixelAt } from "#support/pixels.mjs";
import {
  layouts,
  links,
  sentenceSelector,
} from "#components/usa-link/links.mjs";
import {
  expectExternalIconsPainted,
  expectUnderlinedInEachState,
} from "#components/usa-link/assertions.mjs";

/**
 * The visited color of `.usa-link` on the light background, #54278f. The
 * dark background keeps #dfe1e2 for visited links.
 */
const visitedColor = [84, 39, 143];

/** How many pixels of `link`'s box paint the visited color. */
async function visitedPixels(page, link) {
  const box = await link.boundingBox();
  const png = PNG.sync.read(
    await capture(page, {
      x: Math.floor(box.x),
      y: Math.floor(box.y),
      width: Math.ceil(box.width),
      height: Math.ceil(box.height),
    }),
  );
  let visited = 0;
  for (let y = 0; y < png.height; y += 1)
    for (let x = 0; x < png.width; x += 1)
      if (colorsMatch(pixelAt(png, x, y), visitedColor)) visited += 1;
  return visited;
}

/**
 * Scenario: screenshot each link of the visited example until it paints the
 * visited color.
 * Expected: every link on the light background paints the visited color, so
 * the checks that follow measure visited links and not unvisited ones.
 * Browsers hide visited styles from scripts, and of the three only Firefox
 * paints them under Playwright, after it has looked the link up in its
 * history, which can be after the page has loaded.
 */
async function expectVisitedPainted(page) {
  const all = page.locator(links);
  for (const [index, { label, dark }] of layouts.visited.entries()) {
    if (dark) continue;
    await expect
      .poll(() => visitedPixels(page, all.nth(index)), {
        message: `Visited prerequisite: link ${index + 1}, "${label}", must paint the visited color`,
      })
      .toBeGreaterThanOrEqual(20);
  }
}

/**
 * Scenario: open the default story, then the visited example, whose links all
 * point at the page just opened.
 * Expected: the links paint as visited.
 */
async function openVisited(page, openLink) {
  await openLink("default");
  await openLink("visited");
  await expectVisitedPainted(page);
}

/**
 * Scenario: take the underline and the external icon off every visited link,
 * since both paint in the text color, then hide the text of each link and
 * compare the pixels.
 * Expected: the darkest or lightest text pixel contrasts at least 4.5:1 with
 * the background behind it, on the light background and the dark one.
 */
async function expectVisitedTextContrast(page) {
  const all = page.locator(links);
  const textOnly = await page.addStyleTag({
    content: `${links} { text-decoration: none !important; } ${links}::after { visibility: hidden !important; }`,
  });
  for (const [index, { label }] of layouts.visited.entries())
    await expectPaintContrast(
      page,
      all.nth(index),
      `${await sentenceSelector(page, index)} a { color: transparent !important; }`,
      `Visited text of "${label}"`,
      { minimum: textContrastMinimum, glyph: true },
    );
  await textOnly.evaluate((element) => element.remove());
}

describe("consumer visited example", () => {
  test("[LK-V03-visited] Visited link text has at least 4.5:1 contrast", async ({
    page,
    openLink,
  }) => {
    await openVisited(page, openLink);
    await expectVisitedTextContrast(page);
  });

  test("[LK-V04-visited] Every visited link is underlined idle, hovered, pressed and focused", async ({
    page,
    openLink,
  }) => {
    await openVisited(page, openLink);
    await expectUnderlinedInEachState(page, "visited");
  });

  test("[LK-V05-visited] The visited external link icon has at least 3:1 contrast at 1280px and 320px", async ({
    page,
    openLink,
  }) => {
    await openVisited(page, openLink);
    await expectExternalIconsPainted(page, "visited");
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
   * Scenario: color visited links light gray, then run the visited text
   * contrast check.
   * Expected: the check rejects the first visited link's text below 4.5:1.
   */
  test("[LK-V03-visited] Pale visited text fails the visited text contrast check", async ({
    page,
    openLink,
  }) => {
    await openVisited(page, openLink);
    await page.addStyleTag({
      content: ".usa-link:visited { color: rgb(200, 200, 200) !important; }",
    });
    await expect(expectVisitedTextContrast(page)).rejects.toThrow(
      'Visited text of "a text link" contrast',
    );
  });

  /**
   * Scenario: remove the underline from visited links, then run the visited
   * underline check.
   * Expected: the check rejects the first visited link while idle.
   */
  test("[LK-V04-visited] A visited link without an underline fails the underline check", async ({
    page,
    openLink,
  }) => {
    await openVisited(page, openLink);
    await page.addStyleTag({
      content: "#link-example a { text-decoration: none !important; }",
    });
    await expect(expectUnderlinedInEachState(page, "visited")).rejects.toThrow(
      '"a text link" idle must paint an underline',
    );
  });

  /**
   * Scenario: color visited links, and with them the external icon, light
   * gray, then run the visited icon check.
   * Expected: the check rejects the first visited external icon below 3:1.
   */
  test("[LK-V05-visited] A pale visited external icon fails the icon check", async ({
    page,
    openLink,
  }) => {
    await openVisited(page, openLink);
    await page.addStyleTag({
      content: ".usa-link:visited { color: rgb(230, 230, 230) !important; }",
    });
    await expect(expectExternalIconsPainted(page, "visited")).rejects.toThrow(
      "External icon on link 3 at 1280px contrast",
    );
  });

  /**
   * Scenario: give visited links the unvisited color, then run the visited
   * prerequisite.
   * Expected: the visited prerequisite rejects the first link, which no
   * longer shows that it was visited, so a browser that drops visited styles
   * cannot pass the visited checks.
   */
  test("[LK-V03-visited] A page without the visited color fails the visited prerequisite check", async ({
    page,
    openLink,
  }) => {
    await openLink("default");
    await openLink("visited");
    await page.addStyleTag({
      content: ".usa-link:visited { color: rgb(0, 94, 162) !important; }",
    });
    await expect(expectVisitedPainted(page)).rejects.toThrow(
      'Visited prerequisite: link 1, "a text link", must paint the visited color',
    );
  });
});
