import { describe } from "vitest";
import { axProperties } from "#support/accessibility-tree.mjs";
import { test, expect } from "#components/usa-collection/browser.mjs";
import { layouts } from "#components/usa-collection/collection.mjs";

/**
 * Chromium's accessibility tree, which screen readers read, keeps the list
 * role on the collection and the list item role on each item, though the
 * items show no list markers, and holds each title in a level 3 heading.
 */
async function expectListKept(page, variant) {
  expect(
    await axProperties(page, ".usa-collection"),
    "The collection",
  ).toMatchObject({ ignored: false, role: "list" });
  for (const [index, { title }] of layouts[variant].entries()) {
    const item = `.usa-collection > .usa-collection__item:nth-child(${index + 1})`;
    expect(
      await axProperties(page, item),
      `The item of "${title}"`,
    ).toMatchObject({ ignored: false, role: "listitem" });
    expect(
      await axProperties(page, `${item} .usa-collection__heading`),
      `The heading of "${title}"`,
    ).toMatchObject({ ignored: false, role: "heading", level: 3 });
  }
}

describe("default variant", () => {
  test("[CL-S02] The accessibility tree keeps the list and list item roles on the unmarked items", async ({
    page,
    openCollection,
  }) => {
    await openCollection("default");
    await expectListKept(page, "default");
  });
});

describe("fancy-date variant", () => {
  test("[CL-S02] The accessibility tree keeps the list and list item roles on the unmarked items", async ({
    page,
    openCollection,
  }) => {
    await openCollection("fancy-date");
    await expectListKept(page, "fancy-date");
  });
});

describe("media variant", () => {
  test("[CL-S02] The accessibility tree keeps the list and list item roles on the unmarked items", async ({
    page,
    openCollection,
  }) => {
    await openCollection("media");
    await expectListKept(page, "media");
  });
});

describe("only-headers variant", () => {
  test("[CL-S02] The accessibility tree keeps the list and list item roles on the unmarked items", async ({
    page,
    openCollection,
  }) => {
    await openCollection("only-headers");
    await expectListKept(page, "only-headers");
  });

  /**
   * Scenario: give the second item role="none", then run the list role
   * check.
   * Expected: the check rejects that item, which is no longer a list item.
   */
  test(
    "[CL-S02] An item without its list item role fails the list role check",
    { tags: ["control"] },
    async ({ page, openCollection }) => {
      await openCollection("only-headers");
      await page
        .locator(".usa-collection__item")
        .nth(1)
        .evaluate((item) => item.setAttribute("role", "none"));
      await expect(expectListKept(page, "only-headers")).rejects.toThrow(
        'The item of "The USWDS maturity model"',
      );
    },
  );
});
