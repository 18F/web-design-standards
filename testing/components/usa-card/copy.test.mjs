import { describe } from "vitest";
import { test, expect } from "#components/usa-card/browser.mjs";
import { accessibleNode } from "#support/accessibility-tree.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { layouts, linkLabel, links } from "#components/usa-card/cards.mjs";

/**
 * Scenario: read the visible text and the accessible name of every card
 * link. The template hardcodes the text, so every story reads the same.
 * Expected: each reads "Visit Florida Keys", which says what following the
 * link does and where it leads, rather than a generic "Learn more" whose
 * purpose only the card around it gives.
 */
async function expectLinksNameDestination(page, variant) {
  const all = await page.locator(links).all();
  expect(all, "Card links").toHaveLength(layouts[variant].length);
  for (const [index, link] of all.entries()) {
    expect(
      normalizeSpace(await link.innerText()),
      `Card ${index + 1} link text`,
    ).toBe(linkLabel);
    expect(await accessibleNode(link), `Card ${index + 1} link`).toMatchObject({
      role: "link",
      name: linkLabel,
    });
  }
}

describe("default variant", () => {
  test(
    "[CD-C01] Each card link names what it does and where it leads",
    { tags: ["reviewed-copy"] },
    async ({ page, openCard }) => {
      await openCard("default");
      await expectLinksNameDestination(page, "default");
    },
  );
});

describe("flag variant", () => {
  test(
    "[CD-C01] Each card link names what it does and where it leads",
    { tags: ["reviewed-copy"] },
    async ({ page, openCard }) => {
      await openCard("flag");
      await expectLinksNameDestination(page, "flag");
    },
  );
});

describe("media variant", () => {
  test(
    "[CD-C01] Each card link names what it does and where it leads",
    { tags: ["reviewed-copy"] },
    async ({ page, openCard }) => {
      await openCard("media");
      await expectLinksNameDestination(page, "media");
    },
  );
});

describe("test variant", () => {
  test(
    "[CD-C01] Each card link names what it does and where it leads",
    { tags: ["reviewed-copy"] },
    async ({ page, openCard }) => {
      await openCard("test");
      await expectLinksNameDestination(page, "test");
    },
  );
});
