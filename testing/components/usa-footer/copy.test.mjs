import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { normalizeSpace } from "#support/text.mjs";
import { landmarkNames, tabStops } from "#components/usa-footer/footer.mjs";

const linkKinds = ["return", "primary", "secondary", "social", "contact"];

/**
 * Scenario: read the navigation landmark, every link, the big footer's
 * section and sign-up headings and the sign-up form in the story's literal
 * copy.
 * Expected: one navigation landmark is named "Footer navigation", followed
 * only by the commas each story appends to keep the names apart; each link
 * is named by its visible label, or a social link by its icon's alt text;
 * the big footer's sections are headed "<Topic>" and its form "Sign up",
 * with the field labeled "Your email address" and the button "Sign up".
 */
async function expectLabelsDescribePurpose(page, variant) {
  const name = landmarkNames[variant];
  expect(name.replace(/,+$/, ""), "The landmark name").toBe(
    "Footer navigation",
  );
  expect(
    await page.getByRole("navigation", { name, exact: true }).count(),
    `Navigation landmarks named "${name}"`,
  ).toBe(1);
  const links = await page.locator(".usa-footer a").evaluateAll((elements) =>
    elements.map((link) => ({
      label: link.textContent.trim() || link.querySelector("img")?.alt,
      override: link.getAttribute("aria-label"),
    })),
  );
  expect(
    links.map(({ label }) => normalizeSpace(label)),
    "Link labels",
  ).toEqual(
    tabStops(variant)
      .filter(({ kind }) => linkKinds.includes(kind))
      .map(({ label }) => label),
  );
  expect(
    links.filter(({ override }) => override !== null),
    "Links renamed by aria-label",
  ).toEqual([]);
  const texts = (selector) =>
    page
      .locator(selector)
      .evaluateAll((elements) => elements.map((element) => element.textContent))
      .then((values) => values.map(normalizeSpace));
  const big = variant === "big";
  expect(
    await texts("h4.usa-footer__primary-link"),
    "Section headings",
  ).toEqual(big ? Array(4).fill("<Topic>") : []);
  expect(await texts(".usa-sign-up__heading"), "Sign-up heading").toEqual(
    big ? ["Sign up"] : [],
  );
  expect(await texts(".usa-sign-up label"), "Sign-up field label").toEqual(
    big ? ["Your email address"] : [],
  );
  expect(await texts(".usa-sign-up button"), "Sign-up button label").toEqual(
    big ? ["Sign up"] : [],
  );
}

describe("default variant", () => {
  test(
    "[FT-C01] The navigation, link, heading and sign-up labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openFooter }) => {
      await openFooter("default");
      await expectLabelsDescribePurpose(page, "default");
    },
  );
});

describe("big variant", () => {
  test(
    "[FT-C01] The navigation, link, heading and sign-up labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openFooter }) => {
      await openFooter("big");
      await expectLabelsDescribePurpose(page, "big");
    },
  );
});

describe("slim variant", () => {
  test(
    "[FT-C01] The navigation, link, heading and sign-up labels describe their purpose",
    { tags: ["reviewed-copy"] },
    async ({ page, openFooter }) => {
      await openFooter("slim");
      await expectLabelsDescribePurpose(page, "slim");
    },
  );
});

/**
 * Negative controls break one fixture detail and prove the named check
 * rejects it.
 * Scenario: a story with one label changed, as each control describes.
 * Expected: the label check rejects the changed label.
 */
describe("negative controls", { tags: ["control", "reviewed-copy"] }, () => {
  /**
   * Scenario: rename the Return to top link "Top" with aria-label, then run
   * the label check.
   * Expected: the check rejects the link renamed away from its label.
   */
  test("[FT-C01] A link renamed by aria-label fails the label check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await page
      .locator(".usa-footer__return-to-top a")
      .evaluate((link) => link.setAttribute("aria-label", "Top"));
    await expect(expectLabelsDescribePurpose(page, "slim")).rejects.toThrow(
      "Links renamed by aria-label",
    );
  });

  /**
   * Scenario: change the sign-up button's text to "Submit", then run the
   * label check.
   * Expected: the check rejects the button that no longer says what it does.
   */
  test("[FT-C01] A sign-up button reading Submit fails the label check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.locator(".usa-sign-up button").evaluate((button) => {
      button.textContent = "Submit";
    });
    await expect(expectLabelsDescribePurpose(page, "big")).rejects.toThrow(
      "Sign-up button label",
    );
  });
});
