import { describe } from "vitest";
import { test, expect } from "#components/usa-pagination/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { layouts, navs } from "#components/usa-pagination/pagination.mjs";

/**
 * Scenario: read each navigation landmark's name and the visible text and
 * aria-label of every arrow and page in the story's literal copy.
 * Expected: the landmark is named `landmark`, followed only by the commas
 * each story appends to keep the names apart, the arrows show the
 * previous and next words and are named for the previous and next page,
 * and each page shows its number and is named as that page, the last one
 * as the last page.
 */
async function expectLabelsDescribePurpose(page, variant, landmark) {
  for (const [index, { name, items }] of layouts[variant].entries()) {
    expect(name.replace(/,+$/, ""), "The landmark name").toBe(landmark);
    expect(
      await page.getByRole("navigation", { name, exact: true }).count(),
      `Navigation landmarks named "${name}"`,
    ).toBe(1);
    const copy = await page
      .locator(navs)
      .nth(index)
      .locator(".usa-pagination__item")
      .evaluateAll((elements) =>
        elements.map((item) => ({
          text: item.textContent,
          label: item.querySelector("a, button")?.getAttribute("aria-label"),
        })),
      );
    expect(
      copy.map(({ text, label }) => ({
        text: normalizeSpace(text),
        label: label && normalizeSpace(label),
      })),
      `Copy of navigation ${index + 1}`,
    ).toEqual(
      items.map(({ kind, text, label }) => ({
        text,
        label: kind === "overflow" ? undefined : label,
      })),
    );
  }
}

describe("default variant", () => {
  test(
    "[PG-C01] The navigation, arrow and page labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openPagination }) => {
      await openPagination("default");
      await expectLabelsDescribePurpose(page, "default", "Pagination");
    },
  );
});

describe("unbounded variant", () => {
  test(
    "[PG-C01] The navigation, arrow and page labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openPagination }) => {
      await openPagination("unbounded");
      await expectLabelsDescribePurpose(page, "unbounded", "Pagination");
    },
  );
});

describe("buttons variant", () => {
  test(
    "[PG-C01] The navigation, arrow and page labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openPagination }) => {
      await openPagination("buttons");
      await expectLabelsDescribePurpose(page, "buttons", "Pagination");
    },
  );
});

describe("spanish variant", () => {
  test(
    "[PG-C01] The navigation, arrow and page labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openPagination }) => {
      await openPagination("spanish");
      await expectLabelsDescribePurpose(page, "spanish", "Paginación");
    },
  );
});

describe("spanish-unbounded variant", () => {
  test(
    "[PG-C01] The navigation, arrow and page labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openPagination }) => {
      await openPagination("spanish-unbounded");
      await expectLabelsDescribePurpose(
        page,
        "spanish-unbounded",
        "Paginación",
      );
    },
  );
});
