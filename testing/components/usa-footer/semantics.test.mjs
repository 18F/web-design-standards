import { describe } from "vitest";
import { test, expect } from "#components/usa-footer/browser.mjs";
import { narrowViewport } from "#support/layout.mjs";
import {
  contactLinks,
  expectSectionState,
  landmarkNames,
  resizeFooter,
  sectionButtons,
  signupField,
  socialLinks,
  tabStops,
} from "#components/usa-footer/footer.mjs";

const socialNames = ["Facebook", "Twitter", "YouTube", "Instagram", "RSS"];
const linksPerSection = 4;

// The navigation tree each story's layout implies at 1280px: the primary
// links as one list, or on the big footer each section's heading and then
// its links as a list.
function navigationTree(variant) {
  const links = tabStops(variant).filter(({ kind }) =>
    ["primary", "secondary"].includes(kind),
  );
  const big = variant === "big";
  const sections = big
    ? Array.from({ length: links.length / linksPerSection }, (_, index) =>
        links.slice(index * linksPerSection, (index + 1) * linksPerSection),
      )
    : [links];
  return [
    `- navigation "${landmarkNames[variant]}":`,
    ...sections.flatMap((section) => [
      ...(big ? ['  - heading "<Topic>" [level=4]'] : []),
      "  - list:",
      ...section.flatMap(({ label }) => [
        "    - listitem:",
        `      - link "${label}":`,
        "        - /url: javascript:void(0);",
      ]),
    ]),
  ].join("\n");
}

/**
 * Scenario: read the page's landmarks, the footer navigation's accessibility
 * tree and where the phone and email links sit.
 * Expected: the footer is the page's one contentinfo landmark; it holds one
 * navigation landmark with the story's name, whose links are list items,
 * each big footer list after its section heading; the contact links sit in
 * an address.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/landmarks/examples/contentinfo.html
 */
async function expectFooterStructure(page, variant) {
  const contentinfo = page.getByRole("contentinfo");
  expect(await contentinfo.count(), "Contentinfo landmarks").toBe(1);
  expect(
    await contentinfo.evaluate((element) =>
      element.classList.contains("usa-footer"),
    ),
    "The contentinfo landmark must be the footer",
  ).toBe(true);
  const navigation = contentinfo.getByRole("navigation");
  expect(await navigation.count(), "Footer navigation landmarks").toBe(1);
  expect(await navigation.ariaSnapshot(), "The footer navigation tree").toBe(
    navigationTree(variant),
  );
  expect(
    await page
      .locator(contactLinks)
      .evaluateAll((links) =>
        links.map((link) => Boolean(link.closest("address"))),
      ),
    "Contact links inside an address",
  ).toEqual([true, true]);
}

/**
 * Scenario: at 320px, where the big footer script turns each section heading
 * into a button, read each button's role, name, type and state; open it.
 * Expected: each is a button named for its section, of type button, that
 * controls its list and reports aria-expanded false while the list is hidden
 * and true once it shows, with its links exposed as list items.
 * Source: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 */
async function expectSectionButtonsExposed(page) {
  await resizeFooter(page, narrowViewport);
  const navigation = page.getByRole("contentinfo").getByRole("navigation");
  expect(
    await navigation
      .getByRole("button", { name: "<Topic>", exact: true })
      .count(),
    "Section buttons named <Topic>",
  ).toBe(4);
  for (const [index, button] of (await sectionButtons(page).all()).entries()) {
    expect(
      await button.getAttribute("type"),
      `Section button ${index + 1} type`,
    ).toBe("button");
    await expectSectionState(page, button, false);
    await button.click();
    await expectSectionState(page, button, true);
    const list = page.locator(`#${await button.getAttribute("aria-controls")}`);
    expect(
      await list.getByRole("listitem").count(),
      `List items section button ${index + 1} shows`,
    ).toBe(linksPerSection);
  }
}

/**
 * Scenario: find the sign-up field by its visible label and read its type
 * and autocomplete; find the Sign up button.
 * Expected: one textbox is named "Your email address" by its label, takes
 * type email and declares the email autocomplete purpose, and the Sign up
 * button submits its form.
 * Source: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill-field
 */
async function expectSignupFieldExposed(page) {
  const field = page.getByRole("textbox", { name: "Your email address" });
  expect(await field.count(), "Fields named Your email address").toBe(1);
  expect(
    await field.evaluate(
      (element, selector) => element.matches(selector),
      signupField,
    ),
    "The named field must be the sign-up field",
  ).toBe(true);
  expect(await field.getAttribute("type"), "Sign-up field type").toBe("email");
  expect(
    await field.getAttribute("autocomplete"),
    "Sign-up field autocomplete",
  ).toBe("email");
  const button = page.getByRole("button", { name: "Sign up" });
  expect(await button.count(), "Buttons named Sign up").toBe(1);
  expect(
    await button.evaluate(
      (element) => element.type === "submit" && Boolean(element.form),
    ),
    "The Sign up button must submit its form",
  ).toBe(true);
}

/**
 * Scenario: read each social link's accessible name and the logo image's
 * text alternative.
 * Expected: each social link is named by its icon's alt text, and the logo
 * has empty alt text beside the agency name it repeats, so it is skipped.
 * Source: https://www.w3.org/WAI/tutorials/images/decorative/
 */
async function expectImagesNamed(page, { social }) {
  for (const name of social ? socialNames : [])
    expect(
      await page.getByRole("link", { name, exact: true }).count(),
      `Links named "${name}"`,
    ).toBe(1);
  expect(await page.locator(socialLinks).count(), "Social links").toBe(
    social ? socialNames.length : 0,
  );
  const logo = page.locator(".usa-footer__logo-img");
  expect(await logo.getAttribute("alt"), "Logo alternative text").toBe("");
  expect(
    (await page.locator(".usa-footer__logo-heading").innerText()).trim(),
    "Agency name beside the logo",
  ).not.toBe("");
}

describe("default variant", () => {
  test("[FT-S01] The footer landmark holds a named navigation of link lists and an address", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectFooterStructure(page, "default");
  });

  test("[FT-S04] Social links are named by their icons and the logo is decorative", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await expectImagesNamed(page, { social: true });
  });
});

describe("big variant", () => {
  test("[FT-S01] The footer landmark holds a named navigation of link lists and an address", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectFooterStructure(page, "big");
  });

  test("[FT-S02] Each section button exposes its name, its list and whether it is expanded", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectSectionButtonsExposed(page);
  });

  test("[FT-S03] The sign-up field is labeled, typed for email and declares its purpose", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectSignupFieldExposed(page);
  });

  test("[FT-S04] Social links are named by their icons and the logo is decorative", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await expectImagesNamed(page, { social: true });
  });
});

describe("slim variant", () => {
  test("[FT-S01] The footer landmark holds a named navigation of link lists and an address", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectFooterStructure(page, "slim");
  });

  test("[FT-S04] The logo is decorative beside the agency name", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await expectImagesNamed(page, { social: false });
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
   * Scenario: give the default footer's link list role="none", flattening it
   * out of the tree, then run the structure check.
   * Expected: the check rejects the tree, which no longer shows the list.
   */
  test("[FT-S01] A link list without its list role fails the structure check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page
      .locator(".usa-footer__nav ul")
      .evaluate((list) => list.setAttribute("role", "none"));
    await expect(expectFooterStructure(page, "default")).rejects.toThrow(
      "The footer navigation tree",
    );
  });

  /**
   * Scenario: move the email link out of its address, then run the structure
   * check.
   * Expected: the check rejects the contact link outside the address.
   */
  test("[FT-S01] A contact link outside the address fails the structure check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await page.evaluate(() => {
      const address = document.querySelector(".usa-footer__address");
      address.after(address.querySelectorAll("a")[1]);
    });
    await expect(expectFooterStructure(page, "slim")).rejects.toThrow(
      "Contact links inside an address",
    );
  });

  /**
   * Scenario: at 320px, point the first section button's aria-controls at an
   * ID no element has, then run the section button check.
   * Expected: the check rejects the button, which controls nothing.
   */
  test("[FT-S02] A section button that controls no list fails the section button check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await resizeFooter(page, narrowViewport);
    await sectionButtons(page)
      .first()
      .evaluate((button) => button.setAttribute("aria-controls", "missing"));
    await expect(expectSectionButtonsExposed(page)).rejects.toThrow(
      `The list the "<Topic>" button controls`,
    );
  });

  /**
   * Scenario: at 320px, give every section button a ::before chevron with the
   * words "Expand chevron", then run the section button check.
   * Expected: the check rejects the buttons, whose names now hold more than
   * their section's heading.
   */
  test("[FT-S02] A section button whose chevron adds words to its name fails the section button check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page.addStyleTag({
      content:
        '.usa-footer__primary-link--button::before { content: "Expand chevron " !important; }',
    });
    await expect(expectSectionButtonsExposed(page)).rejects.toThrow(
      "Section buttons named <Topic>",
    );
  });

  /**
   * Scenario: remove the sign-up field's autocomplete attribute, then run the
   * sign-up field check.
   * Expected: the check rejects the field that declares no purpose.
   */
  test("[FT-S03] A field without autocomplete fails the sign-up field check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("big");
    await page
      .locator(signupField)
      .evaluate((field) => field.removeAttribute("autocomplete"));
    await expect(expectSignupFieldExposed(page)).rejects.toThrow(
      "Sign-up field autocomplete",
    );
  });

  /**
   * Scenario: replace the first social icon's alt text with "icon", then run
   * the image name check.
   * Expected: the check rejects the missing link named Facebook.
   */
  test("[FT-S04] A social icon with generic alt text fails the image name check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("default");
    await page
      .locator(".usa-social-link__icon")
      .first()
      .evaluate((icon) => icon.setAttribute("alt", "icon"));
    await expect(expectImagesNamed(page, { social: true })).rejects.toThrow(
      'Links named "Facebook"',
    );
  });

  /**
   * Scenario: give the logo image the alt text "logo", then run the image
   * name check.
   * Expected: the check rejects the logo, which a screen reader would now
   * announce.
   */
  test("[FT-S04] A logo with alt text fails the image name check", async ({
    page,
    openFooter,
  }) => {
    await openFooter("slim");
    await page
      .locator(".usa-footer__logo-img")
      .evaluate((logo) => logo.setAttribute("alt", "logo"));
    await expect(expectImagesNamed(page, { social: false })).rejects.toThrow(
      "Logo alternative text",
    );
  });
});
