import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
import { expectClearOfStickyHeader, stickyViewport } from "#support/layout.mjs";
import { walkCards } from "#components/usa-card/cards.mjs";

/**
 * Scenario: on a 390 by 650px page whose sticky header covers the top of the
 * viewport, scroll each card link one link height below the bottom of the
 * viewport, then Tab onto it from the sentinel before the cards or the link
 * before it.
 * Expected: each focused link scrolls fully into view below the header.
 */
async function expectEachFocusedLinkBelowStickyHeader(page, variant) {
  await walkCards(
    page,
    variant,
    () => expectClearOfStickyHeader(page.locator(":focus")),
    { belowFold: true },
  );
}

describe("default variant", () => {
  test("[CD-V05] Each focused card link stays visible below the sticky header", async ({
    page,
    openCard,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCard("default", { layout: "sticky" });
    await expectEachFocusedLinkBelowStickyHeader(page, "default");
  });
});

describe("flag variant", () => {
  test("[CD-V05] Each focused card link stays visible below the sticky header", async ({
    page,
    openCard,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCard("flag", { layout: "sticky" });
    await expectEachFocusedLinkBelowStickyHeader(page, "flag");
  });
});

describe("media variant", () => {
  test("[CD-V05] Each focused card link stays visible below the sticky header", async ({
    page,
    openCard,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCard("media", { layout: "sticky" });
    await expectEachFocusedLinkBelowStickyHeader(page, "media");
  });
});

describe("test variant", () => {
  test("[CD-V05] Each focused card link stays visible below the sticky header", async ({
    page,
    openCard,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCard("test", { layout: "sticky" });
    await expectEachFocusedLinkBelowStickyHeader(page, "test");
  });
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: the sticky header grows to the full viewport height.
 * Expected: the sticky header check rejects the first focused card link.
 */
describe("negative controls", { tags: ["control"] }, () => {
  test("[CD-V05] A header that fills the viewport fails the sticky header check", async ({
    page,
    openCard,
  }) => {
    await page.setViewportSize(stickyViewport);
    await openCard("default", { layout: "sticky" });
    await page.addStyleTag({
      content: "#sticky-heading { min-height: 100vh !important; }",
    });
    await expect(
      expectEachFocusedLinkBelowStickyHeader(page, "default"),
    ).rejects.toThrow(/not covered by the sticky header/);
  });
});
