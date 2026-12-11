import { describe } from "vitest";
import { test, expect } from "#components/usa-collection/browser.mjs";
import { expectFocus } from "#support/focus.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import {
  splitTitleLines,
  titleLines,
  walkLinks,
} from "#components/usa-collection/collection.mjs";

/**
 * Scenario: on a 390 by 650px page with a sticky header, Tab onto the
 * control before the collection, then through every title link.
 * Expected: the first line of each focused title scrolls fully into view
 * below the header, and a hit test at its center lands on it. A title is
 * then never entirely hidden, even where a browser scrolling in whole pixels
 * leaves a fraction of a pixel of its last line past the viewport.
 */
async function expectFocusedBelowStickyHeader(page, variant) {
  await splitTitleLines(page);
  await page.keyboard.press("Tab");
  await expectFocus(page, "before-collection");
  await walkLinks(page, variant, (index) =>
    expectClearOfStickyHeader(titleLines(page, index).first()),
  );
}

describe("default variant", () => {
  test("[CL-V08] The first line of each focused title link stays visible below the sticky header", async ({
    page,
    openCollection,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCollection("default", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page, "default");
  });
});

describe("fancy-date variant", () => {
  test("[CL-V08] The first line of each focused title link stays visible below the sticky header", async ({
    page,
    openCollection,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCollection("fancy-date", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page, "fancy-date");
  });
});

describe("media variant", () => {
  test("[CL-V08] The first line of each focused title link stays visible below the sticky header", async ({
    page,
    openCollection,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCollection("media", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page, "media");
  });
});

describe("only-headers variant", () => {
  test("[CL-V08] The first line of each focused title link stays visible below the sticky header", async ({
    page,
    openCollection,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCollection("only-headers", { layout: "sticky" });
    await expectFocusedBelowStickyHeader(page, "only-headers");
  });
});

/**
 * Negative controls break one detail of the sticky header page and prove
 * the named check rejects it.
 * Scenario: a sticky header page with one detail broken, as each control
 * describes.
 * Expected: the named check rejects the broken detail.
 */
describe("negative controls", { tags: ["control"] }, () => {
  /**
   * Scenario: the sticky header grows to the full viewport height.
   * Expected: the sticky header check rejects the first line of the first
   * focused title link.
   */
  test("[CL-V08] A header that fills the viewport fails the sticky header check", async ({
    page,
    openCollection,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCollection("default", { layout: "sticky" });
    await page.addStyleTag({
      content: "#sticky-heading { min-height: 100vh !important; }",
    });
    await expect(
      expectFocusedBelowStickyHeader(page, "default"),
    ).rejects.toThrow(
      /^Gears of Government .*must be visible and not covered by the sticky header/,
    );
  });
});
